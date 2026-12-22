// ============================================================
//  src/modules/leads/leads.service.ts
//  Business logic and authorization orchestration for Leads.
// ============================================================

import { leadsRepository } from './leads.repository';
import {
  CreateLeadDto,
  UpdateLeadDto,
  AssignLeadDto,
  CreateFollowUpDto,
  CompleteFollowUpDto,
  CreateCounsellingSessionDto,
  LeadsFilter,
  LeadStatus,
} from './leads.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';
import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { recordAuditLogInTx } from '../../utils/audit';

export class LeadsService {
  /**
   * Helper to resolve lead and enforce strict multi-branch authorization.
   * Throws 404 if lead does not exist, 403 Forbidden if user lacks branch access.
   */
  async resolveAndAuthorizeLead(leadId: string, userId: string) {
    const lead = await prisma.lead.findFirst({
      where: { id: leadId, deletedAt: null },
      select: {
        id: true,
        leadNo: true,
        branchId: true,
        status: true,
        assignedToId: true,
        phone: true,
      },
    });

    if (!lead) {
      throw ApiError.notFound('Lead not found.');
    }

    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null && !authorizedBranches.includes(lead.branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to access data for this lead.',
      );
    }

    return lead;
  }

  /**
   * Generates a unique, concurrency-safe lead code.
   * Format: LEAD-YYYY-BRANCH_CODE-XXXX
   */
  async generateUniqueLeadCode(
    branchId: string,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<string> {
    const branch = await client.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });

    if (!branch) {
      throw ApiError.badRequest('Invalid branch ID specified.');
    }

    const year = new Date().getFullYear();
    const branchCode = branch.code.toUpperCase();

    // Atomic increment using database upsert
    const sequence = await leadsRepository.getNextSequence(branchId, year, client);
    const padded = String(sequence).padStart(4, '0');

    return `LEAD-${year}-${branchCode}-${padded}`;
  }

  /**
   * Create a new lead with duplicate phone check, atomic code generation, and optional assignment.
   */
  async create(dto: CreateLeadDto, userId: string, ipAddress?: string, userAgent?: string) {
    // 1. Authorize branch access
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null && !authorizedBranches.includes(dto.branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to create leads in this branch.',
      );
    }

    // 2. Validate branch existence
    const branch = await prisma.branch.findFirst({
      where: { id: dto.branchId, deletedAt: null, isActive: true },
    });
    if (!branch) {
      throw ApiError.badRequest('The specified branch does not exist or is inactive.');
    }

    // 3. Duplicate phone check within same branch
    const existing = await leadsRepository.findDuplicatePhone(dto.phone, dto.branchId);
    if (existing) {
      throw ApiError.conflict(
        `A lead with phone number "${dto.phone}" already exists in this branch (Lead No: ${existing.leadNo}).`,
      );
    }

    // 4. Validate assignedTo user if provided
    if (dto.assignedToId) {
      const assignedUser = await prisma.user.findFirst({
        where: { id: dto.assignedToId, deletedAt: null, isActive: true },
      });
      if (!assignedUser) {
        throw ApiError.badRequest('The assigned counsellor does not exist or is inactive.');
      }
    }

    // 5. Atomic transaction
    const lead = await prisma.$transaction(async (tx) => {
      const leadNo = await this.generateUniqueLeadCode(dto.branchId, tx);
      const initialStatus: LeadStatus = dto.assignedToId ? 'assigned' : 'new';
      const assignedAt = dto.assignedToId ? new Date() : null;

      const created = await leadsRepository.create(
        {
          leadNo,
          firstName: dto.firstName,
          lastName: dto.lastName,
          email: dto.email || null,
          phone: dto.phone,
          alternatePhone: dto.alternatePhone || null,
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
          gender: dto.gender || null,
          address: dto.address || null,
          city: dto.city || null,
          state: dto.state || null,
          pincode: dto.pincode || null,
          source: dto.source || 'other',
          priority: dto.priority || 'medium',
          status: initialStatus,
          branch: { connect: { id: dto.branchId } },
          ...(dto.assignedToId ? { assignedTo: { connect: { id: dto.assignedToId } } } : {}),
          assignedAt,
          ...(dto.universityId ? { university: { connect: { id: dto.universityId } } } : {}),
          ...(dto.collegeId ? { college: { connect: { id: dto.collegeId } } } : {}),
          ...(dto.courseId ? { course: { connect: { id: dto.courseId } } } : {}),
          ...(dto.academicSessionId ? { academicSession: { connect: { id: dto.academicSessionId } } } : {}),
          ...(dto.intakeId ? { intake: { connect: { id: dto.intakeId } } } : {}),
          nextFollowUpDate: new Date(),
          notes: dto.notes || null,
        },
        tx,
      );

      // Auto-create initial pending follow-up so new enquiries appear in Follow-Ups Queue immediately
      try {
        await (tx as any).leadFollowUp.create({
          data: {
            leadId: lead.id,
            type: 'call',
            status: 'pending',
            scheduledAt: new Date(),
            notes: dto.notes ? `Initial enquiry: ${dto.notes}` : 'Initial admission enquiry follow-up',
            createdById: userId,
          },
        });
      } catch (followUpErr) {
        console.warn('Auto follow-up skipped:', (followUpErr as Error).message);
      }

      // Record assignment if assigned initially
      if (dto.assignedToId) {
        await leadsRepository.createAssignment(
          {
            lead: { connect: { id: created.id } },
            assignedTo: { connect: { id: dto.assignedToId } },
            assignedBy: { connect: { id: userId } },
            reason: 'Initial assignment on lead creation',
          },
          tx,
        );
        await tx.notification.create({
          data: {
            userId: dto.assignedToId,
            branchId: dto.branchId || null,
            title: 'New Lead Assigned',
            body: `You have been assigned a new enquiry: ${dto.firstName} ${dto.lastName || ''} (${created.leadNo})`.trim(),
            channel: 'in_app',
            category: 'alert',
          },
        });
      }

      await recordAuditLogInTx(tx, {
        userId,
        action: 'create',
        module: 'leads',
        targetId: created.id,
        newData: created as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return created;
    });

    return lead;
  }

  /**
   * Get leads with filtering and pagination.
   */
  async getAll(filter: LeadsFilter, userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    filter.accessibleBranchIds = authorizedBranches;

    const { page, limit } = parsePagination(filter);
    const filterWithPaging: LeadsFilter = { ...filter, page, limit };

    const [leads, total] = await Promise.all([
      leadsRepository.findMany(filterWithPaging),
      leadsRepository.count(filterWithPaging),
    ]);

    const meta = buildPaginationMeta(total, { page, limit });
    return { leads, meta };
  }

  /**
   * Get single lead by ID.
   */
  async getById(id: string, userId: string) {
    await this.resolveAndAuthorizeLead(id, userId);
    const lead = await leadsRepository.findById(id);
    if (!lead) {
      throw ApiError.notFound('Lead not found.');
    }
    return lead;
  }

  /**
   * Update lead details.
   */
  async update(id: string, dto: UpdateLeadDto, userId: string, ipAddress?: string, userAgent?: string) {
    const currentLead = await this.resolveAndAuthorizeLead(id, userId);

    // If phone or branch is changing, ensure uniqueness
    const targetBranchId = dto.branchId || currentLead.branchId;
    const targetPhone = dto.phone || currentLead.phone;
    if (targetPhone !== currentLead.phone || targetBranchId !== currentLead.branchId) {
      const existing = await leadsRepository.findDuplicatePhone(targetPhone, targetBranchId, id);
      if (existing) {
        throw ApiError.conflict(
          `A lead with phone number "${targetPhone}" already exists in this branch.`,
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: Prisma.LeadUpdateInput = {
        ...(dto.firstName !== undefined ? { firstName: dto.firstName } : {}),
        ...(dto.lastName !== undefined ? { lastName: dto.lastName } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.alternatePhone !== undefined ? { alternatePhone: dto.alternatePhone } : {}),
        ...(dto.dateOfBirth !== undefined ? { dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null } : {}),
        ...(dto.gender !== undefined ? { gender: dto.gender } : {}),
        ...(dto.address !== undefined ? { address: dto.address } : {}),
        ...(dto.city !== undefined ? { city: dto.city } : {}),
        ...(dto.state !== undefined ? { state: dto.state } : {}),
        ...(dto.pincode !== undefined ? { pincode: dto.pincode } : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.lostReason !== undefined ? { lostReason: dto.lostReason } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...(dto.universityId !== undefined
          ? dto.universityId
            ? { university: { connect: { id: dto.universityId } } }
            : { university: { disconnect: true } }
          : {}),
        ...(dto.collegeId !== undefined
          ? dto.collegeId
            ? { college: { connect: { id: dto.collegeId } } }
            : { college: { disconnect: true } }
          : {}),
        ...(dto.courseId !== undefined
          ? dto.courseId
            ? { course: { connect: { id: dto.courseId } } }
            : { course: { disconnect: true } }
          : {}),
        ...(dto.academicSessionId !== undefined
          ? dto.academicSessionId
            ? { academicSession: { connect: { id: dto.academicSessionId } } }
            : { academicSession: { disconnect: true } }
          : {}),
        ...(dto.intakeId !== undefined
          ? dto.intakeId
            ? { intake: { connect: { id: dto.intakeId } } }
            : { intake: { disconnect: true } }
          : {}),
      };

      const res = await leadsRepository.update(id, updateData, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'edit',
        module: 'leads',
        targetId: id,
        oldData: currentLead as unknown as Record<string, unknown>,
        newData: res as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Assign or reassign lead to a counsellor.
   */
  async assign(id: string, dto: AssignLeadDto, userId: string, ipAddress?: string, userAgent?: string) {
    const currentLead = await this.resolveAndAuthorizeLead(id, userId);

    const targetUser = await prisma.user.findFirst({
      where: { id: dto.assignedToId, deletedAt: null, isActive: true },
    });
    if (!targetUser) {
      throw ApiError.badRequest('The assigned counsellor does not exist or is inactive.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Create assignment log
      await leadsRepository.createAssignment(
        {
          lead: { connect: { id } },
          ...(currentLead.assignedToId ? { assignedFrom: { connect: { id: currentLead.assignedToId } } } : {}),
          assignedTo: { connect: { id: dto.assignedToId } },
          assignedBy: { connect: { id: userId } },
          reason: dto.reason || 'Lead assigned',
        },
        tx,
      );

      const newStatus = currentLead.status === 'new' ? 'assigned' : currentLead.status;

      const res = await leadsRepository.update(
        id,
        {
          assignedTo: { connect: { id: dto.assignedToId } },
          assignedAt: new Date(),
          status: newStatus,
        },
        tx,
      );

      await tx.notification.create({
        data: {
          userId: dto.assignedToId,
          branchId: currentLead.branchId || null,
          title: 'New Lead Assigned',
          body: `You have been assigned enquiry ${currentLead.leadNo} (${currentLead.phone})`,
          channel: 'in_app',
          category: 'alert',
        },
      });

      await recordAuditLogInTx(tx, {
        userId,
        action: 'assign',
        module: 'leads',
        targetId: id,
        oldData: { assignedToId: currentLead.assignedToId },
        newData: { assignedToId: dto.assignedToId, status: newStatus },
        ipAddress,
        userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Schedule a follow-up for a lead.
   */
  async scheduleFollowUp(
    leadId: string,
    dto: CreateFollowUpDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const lead = await this.resolveAndAuthorizeLead(leadId, userId);

    const scheduledDate = new Date(dto.scheduledAt);
    const nextDate = dto.nextFollowUpDate ? new Date(dto.nextFollowUpDate) : scheduledDate;

    const followUp = await prisma.$transaction(async (tx) => {
      const created = await leadsRepository.createFollowUp(
        {
          lead: { connect: { id: leadId } },
          counsellor: { connect: { id: userId } },
          type: dto.type || 'phone_call',
          scheduledAt: scheduledDate,
          remarks: dto.remarks,
          nextFollowUpDate: nextDate,
          status: 'scheduled',
        },
        tx,
      );

      // Update lead nextFollowUpDate and move status from new/assigned to contacted if applicable
      const updateLeadData: Prisma.LeadUpdateInput = {
        nextFollowUpDate: nextDate,
      };
      if (['new', 'assigned'].includes(lead.status)) {
        updateLeadData.status = 'contacted';
      }

      await leadsRepository.update(leadId, updateLeadData, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'create',
        module: 'leads',
        targetId: created.id,
        newData: created as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return created;
    });

    return followUp;
  }

  /**
   * Complete a scheduled follow-up.
   */
  async completeFollowUp(
    leadId: string,
    followUpId: string,
    dto: CompleteFollowUpDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    await this.resolveAndAuthorizeLead(leadId, userId);

    const followUp = await leadsRepository.findFollowUpById(followUpId);
    if (!followUp || followUp.lead.id !== leadId) {
      throw ApiError.notFound('Follow-up record not found for this lead.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const completed = await leadsRepository.updateFollowUp(
        followUpId,
        {
          completedAt: dto.completedAt ? new Date(dto.completedAt) : new Date(),
          outcome: dto.outcome,
          remarks: dto.remarks,
          status: 'completed',
          nextFollowUpDate: dto.nextFollowUpDate ? new Date(dto.nextFollowUpDate) : null,
        },
        tx,
      );

      const leadUpdate: Prisma.LeadUpdateInput = {
        lastContactedAt: new Date(),
        nextFollowUpDate: dto.nextFollowUpDate ? new Date(dto.nextFollowUpDate) : null,
        ...(dto.updateLeadStatus ? { status: dto.updateLeadStatus } : {}),
      };

      await leadsRepository.update(leadId, leadUpdate, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'edit',
        module: 'leads',
        targetId: followUpId,
        newData: completed as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return completed;
    });

    return updated;
  }

  /**
   * Get all follow-ups for a lead.
   */
  async getFollowUps(leadId: string, userId: string) {
    await this.resolveAndAuthorizeLead(leadId, userId);
    return leadsRepository.getFollowUps(leadId);
  }

  /**
   * Get assignment history for a lead.
   */
  async getAssignments(leadId: string, userId: string) {
    await this.resolveAndAuthorizeLead(leadId, userId);
    return leadsRepository.getAssignments(leadId);
  }

  /**
   * Record a comprehensive counselling session.
   */
  async recordCounsellingSession(
    leadId: string,
    dto: CreateCounsellingSessionDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    await this.resolveAndAuthorizeLead(leadId, userId);

    const session = await prisma.$transaction(async (tx) => {
      const created = await leadsRepository.createCounsellingSession(
        {
          lead: { connect: { id: leadId } },
          counsellor: { connect: { id: userId } },
          sessionDate: dto.sessionDate ? new Date(dto.sessionDate) : new Date(),
          mode: dto.mode || 'in_person',
          studentBackground: dto.studentBackground || null,
          careerAspirations: dto.careerAspirations || null,
          recommendedCourses: dto.recommendedCourses || null,
          outcome: dto.outcome,
          nextAction: dto.nextAction,
          remarks: dto.remarks,
        },
        tx,
      );

      // Transition lead status to counselled and set lastContactedAt
      await leadsRepository.update(
        leadId,
        {
          status: 'counselled',
          lastContactedAt: new Date(),
        },
        tx,
      );

      await recordAuditLogInTx(tx, {
        userId,
        action: 'create',
        module: 'counselling',
        targetId: created.id,
        newData: created as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return created;
    });

    return session;
  }

  /**
   * Get counselling sessions for a lead.
   */
  async getCounsellingSessions(leadId: string, userId: string) {
    await this.resolveAndAuthorizeLead(leadId, userId);
    return leadsRepository.getCounsellingSessions(leadId);
  }

  /**
   * Soft delete a lead.
   */
  async delete(id: string, userId: string, ipAddress?: string, userAgent?: string) {
    const lead = await this.resolveAndAuthorizeLead(id, userId);

    const deleted = await prisma.$transaction(async (tx) => {
      const res = await leadsRepository.softDelete(id, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'delete',
        module: 'leads',
        targetId: id,
        oldData: lead as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return res;
    });

    return deleted;
  }
}

export const leadsService = new LeadsService();
