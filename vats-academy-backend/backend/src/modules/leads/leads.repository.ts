// ============================================================
//  src/modules/leads/leads.repository.ts
//  Database access layer for the Lead Management module.
// ============================================================

import { prisma } from '../../config/database';
import {
  CreateLeadDto,
  UpdateLeadDto,
  LeadsFilter,
  AssignLeadDto,
  CreateFollowUpDto,
  CompleteFollowUpDto,
  CreateCounsellingSessionDto,
} from './leads.types';
import { Prisma } from '@prisma/client';

export class LeadsRepository {
  /**
   * Concurrency-safe atomic sequence generation for leadNo.
   * Format: LEAD-YYYY-BRANCH_CODE-XXXX
   */
  async getNextSequence(
    branchId: string,
    year: number,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<number> {
    const sequence = await client.leadCodeSequence.upsert({
      where: {
        branchId_year: { branchId, year },
      },
      create: {
        branchId,
        year,
        lastSequence: 1,
      },
      update: {
        lastSequence: { increment: 1 },
      },
      select: { lastSequence: true },
    });

    return sequence.lastSequence;
  }

  /**
   * Check for duplicate phone within the same branch among active leads.
   */
  async findDuplicatePhone(
    phone: string,
    branchId: string,
    excludeLeadId?: string,
  ) {
    return prisma.lead.findFirst({
      where: {
        phone,
        branchId,
        deletedAt: null,
        ...(excludeLeadId ? { id: { not: excludeLeadId } } : {}),
      },
    });
  }

  /**
   * Build Prisma where input from LeadsFilter.
   */
  private buildWhereClause(filter: LeadsFilter): Prisma.LeadWhereInput {
    const where: Prisma.LeadWhereInput = {
      deletedAt: null,
    };

    if (filter.accessibleBranchIds !== null && filter.accessibleBranchIds !== undefined) {
      where.branchId = { in: filter.accessibleBranchIds };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.source) {
      where.source = filter.source;
    }

    if (filter.priority) {
      where.priority = filter.priority;
    }

    if (filter.assignedToId || filter.counsellorId) {
      where.assignedToId = filter.assignedToId || filter.counsellorId;
    }

    if (filter.courseId) {
      where.courseId = filter.courseId;
    }

    if (filter.universityId) {
      where.universityId = filter.universityId;
    }

    if (filter.collegeId) {
      where.collegeId = filter.collegeId;
    }

    if (filter.academicSessionId) {
      where.academicSessionId = filter.academicSessionId;
    }

    if (filter.intakeId) {
      where.intakeId = filter.intakeId;
    }

    if (filter.followUpPending) {
      where.nextFollowUpDate = { not: null };
    }

    if (filter.overdueFollowUp) {
      where.nextFollowUpDate = {
        lt: new Date(),
        not: null,
      };
      where.status = { notIn: ['admitted', 'lost', 'junk'] };
    }

    if (filter.startDate || filter.endDate) {
      where.createdAt = {};
      if (filter.startDate) {
        where.createdAt.gte = new Date(filter.startDate);
      }
      if (filter.endDate) {
        where.createdAt.lte = new Date(filter.endDate);
      }
    }

    if (filter.search) {
      const q = filter.search.trim();
      where.OR = [
        { leadNo: { contains: q } },
        { firstName: { contains: q } },
        { lastName: { contains: q } },
        { phone: { contains: q } },
        { email: { contains: q } },
      ];
    }

    return where;
  }

  /**
   * Find leads with filtering, pagination, and relation includes.
   */
  async findMany(filter: LeadsFilter) {
    const where = this.buildWhereClause(filter);
    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const skip = (page - 1) * limit;

    const sortBy = filter.sortBy || 'createdAt';
    const sortOrder = filter.sortOrder || 'desc';

    return prisma.lead.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        course: { select: { id: true, name: true, code: true } },
        university: { select: { id: true, name: true, code: true } },
        college: { select: { id: true, name: true, code: true } },
        academicSession: { select: { id: true, name: true } },
        intake: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Count total leads matching filter conditions.
   */
  async count(filter: LeadsFilter): Promise<number> {
    const where = this.buildWhereClause(filter);
    return prisma.lead.count({ where });
  }

  /**
   * Find single lead by ID with comprehensive relation graphs.
   */
  async findById(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.lead.findFirst({
      where: { id, deletedAt: null },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        course: { select: { id: true, name: true, code: true, level: true } },
        university: { select: { id: true, name: true, code: true } },
        college: { select: { id: true, name: true, code: true } },
        academicSession: { select: { id: true, name: true } },
        intake: { select: { id: true, name: true } },
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: {
            assignedFrom: { select: { id: true, firstName: true, lastName: true } },
            assignedTo: { select: { id: true, firstName: true, lastName: true } },
            assignedBy: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        followUps: {
          orderBy: { scheduledAt: 'desc' },
          include: {
            counsellor: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        counsellingSessions: {
          orderBy: { sessionDate: 'desc' },
          include: {
            counsellor: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        admissions: {
          where: { deletedAt: null },
          select: { id: true, applicationNo: true, admissionNo: true, status: true, createdAt: true },
        },
      },
    });
  }

  /**
   * Create a new lead record.
   */
  async create(
    data: Prisma.LeadCreateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.lead.create({
      data,
      include: {
        branch: { select: { id: true, name: true, code: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  /**
   * Update lead record.
   */
  async update(
    id: string,
    data: Prisma.LeadUpdateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.lead.update({
      where: { id },
      data,
      include: {
        branch: { select: { id: true, name: true, code: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  /**
   * Soft delete a lead.
   */
  async softDelete(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.lead.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Record a lead assignment in immutable audit table.
   */
  async createAssignment(
    data: Prisma.LeadAssignmentCreateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.leadAssignment.create({
      data,
      include: {
        assignedFrom: { select: { id: true, firstName: true, lastName: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Fetch all assignment history for a lead.
   */
  async getAssignments(leadId: string) {
    return prisma.leadAssignment.findMany({
      where: { leadId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedFrom: { select: { id: true, firstName: true, lastName: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Create follow-up record for lead.
   */
  async createFollowUp(
    data: Prisma.LeadFollowUpCreateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.leadFollowUp.create({
      data,
      include: {
        counsellor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Find single follow up by ID.
   */
  async findFollowUpById(id: string) {
    return prisma.leadFollowUp.findUnique({
      where: { id },
      include: {
        lead: { select: { id: true, branchId: true } },
        counsellor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Update follow up.
   */
  async updateFollowUp(
    id: string,
    data: Prisma.LeadFollowUpUpdateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.leadFollowUp.update({
      where: { id },
      data,
      include: {
        counsellor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Get all follow-ups for a lead.
   */
  async getFollowUps(leadId: string) {
    return prisma.leadFollowUp.findMany({
      where: { leadId },
      orderBy: { scheduledAt: 'desc' },
      include: {
        counsellor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Create counselling session.
   */
  async createCounsellingSession(
    data: Prisma.CounsellingSessionCreateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.counsellingSession.create({
      data,
      include: {
        counsellor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Get counselling sessions for a lead.
   */
  async getCounsellingSessions(leadId: string) {
    return prisma.counsellingSession.findMany({
      where: { leadId },
      orderBy: { sessionDate: 'desc' },
      include: {
        counsellor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }
}

export const leadsRepository = new LeadsRepository();
