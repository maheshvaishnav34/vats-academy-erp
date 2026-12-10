// ============================================================
//  src/modules/admissions/admissions.service.ts
//  Business logic, application workflow, and idempotent student conversion.
// ============================================================

import { admissionsRepository } from './admissions.repository';
import {
  CreateApplicationDto,
  UpdateApplicationDto,
  ReviewApplicationDto,
  ConfirmAdmissionDto,
  ConvertToStudentDto,
  CreateApplicationDocumentDto,
  VerifyApplicationDocumentDto,
  AdmissionsFilter,
} from './admissions.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';
import { studentsService } from '../students/students.service';
import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { recordAuditLogInTx } from '../../utils/audit';
import { notificationTriggersService } from '../../services/notificationTriggers.service';
import { logger } from '../../utils/logger';

export class AdmissionsService {
  /**
   * Helper to resolve admission/application and enforce multi-branch authorization.
   */
  async resolveAndAuthorizeAdmission(admissionId: string, userId: string) {
    const admission = await prisma.admission.findFirst({
      where: { id: admissionId, deletedAt: null },
      select: {
        id: true,
        applicationNo: true,
        admissionNo: true,
        branchId: true,
        status: true,
        studentId: true,
        leadId: true,
        courseId: true,
        universityId: true,
        collegeId: true,
        academicSessionId: true,
        intakeId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
      },
    });

    if (!admission) {
      throw ApiError.notFound('Admission application not found.');
    }

    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null && !authorizedBranches.includes(admission.branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to access data for this admission application.',
      );
    }

    return admission;
  }

  /**
   * Generates a unique, concurrency-safe application code.
   * Format: APP-YYYY-BRANCH_CODE-XXXX
   */
  async generateUniqueApplicationCode(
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

    const sequence = await admissionsRepository.getNextSequence(branchId, year, client);
    const padded = String(sequence).padStart(4, '0');

    return `APP-${year}-${branchCode}-${padded}`;
  }

  /**
   * Generates a unique, concurrency-safe admission code.
   * Format: ADM-YYYY-BRANCH_CODE-XXXX
   */
  async generateUniqueAdmissionCode(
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

    const sequence = await admissionsRepository.getNextSequence(branchId, year, client);
    const padded = String(sequence).padStart(4, '0');

    return `ADM-${year}-${branchCode}-${padded}`;
  }

  /**
   * Create an application.
   */
  async create(dto: CreateApplicationDto, userId: string, ipAddress?: string, userAgent?: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null && !authorizedBranches.includes(dto.branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to create applications in this branch.',
      );
    }

    const branch = await prisma.branch.findFirst({
      where: { id: dto.branchId, deletedAt: null, isActive: true },
    });
    if (!branch) {
      throw ApiError.badRequest('The specified branch does not exist or is inactive.');
    }

    const course = await prisma.course.findFirst({
      where: { id: dto.courseId, deletedAt: null, isActive: true },
    });
    if (!course) {
      throw ApiError.badRequest('The specified course does not exist or is inactive.');
    }

    // If linked to lead, verify lead exists
    if (dto.leadId) {
      const lead = await prisma.lead.findFirst({
        where: { id: dto.leadId, deletedAt: null },
      });
      if (!lead) {
        throw ApiError.badRequest('Linked lead does not exist.');
      }
    }

    const application = await prisma.$transaction(async (tx) => {
      const applicationNo = await this.generateUniqueApplicationCode(dto.branchId, tx);

      const created = await admissionsRepository.create(
        {
          applicationNo,
          branch: { connect: { id: dto.branchId } },
          course: { connect: { id: dto.courseId } },
          ...(dto.leadId ? { lead: { connect: { id: dto.leadId } } } : {}),
          ...(dto.universityId ? { university: { connect: { id: dto.universityId } } } : {}),
          ...(dto.collegeId ? { college: { connect: { id: dto.collegeId } } } : {}),
          ...(dto.academicSessionId ? { academicSession: { connect: { id: dto.academicSessionId } } } : {}),
          ...(dto.intakeId ? { intake: { connect: { id: dto.intakeId } } } : {}),
          firstName: dto.firstName,
          lastName: dto.lastName,
          email: dto.email || null,
          phone: dto.phone,
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
          gender: dto.gender || null,
          status: 'submitted',
          notes: dto.notes || null,
        },
        tx,
      );

      // If linked to lead, update lead status to application_created
      if (dto.leadId) {
        await tx.lead.update({
          where: { id: dto.leadId },
          data: { status: 'application_created' },
        });
      }

      await recordAuditLogInTx(tx, {
        userId,
        action: 'create',
        module: 'admissions',
        targetId: created.id,
        newData: created as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return created;
    });

    return application;
  }

  /**
   * List applications with filters and pagination.
   */
  async getAll(filter: AdmissionsFilter, userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    filter.accessibleBranchIds = authorizedBranches;

    const { page, limit } = parsePagination(filter);
    const filterWithPaging: AdmissionsFilter = { ...filter, page, limit };

    const [applications, total] = await Promise.all([
      admissionsRepository.findMany(filterWithPaging),
      admissionsRepository.count(filterWithPaging),
    ]);

    const meta = buildPaginationMeta(total, { page, limit });
    return { applications, meta };
  }

  /**
   * Get single application / admission by ID.
   */
  async getById(id: string, userId: string) {
    await this.resolveAndAuthorizeAdmission(id, userId);
    const record = await admissionsRepository.findById(id);
    if (!record) {
      throw ApiError.notFound('Admission application not found.');
    }
    return record;
  }

  /**
   * Update application details.
   */
  async update(id: string, dto: UpdateApplicationDto, userId: string, ipAddress?: string, userAgent?: string) {
    const current = await this.resolveAndAuthorizeAdmission(id, userId);

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: Prisma.AdmissionUpdateInput = {
        ...(dto.firstName !== undefined ? { firstName: dto.firstName } : {}),
        ...(dto.lastName !== undefined ? { lastName: dto.lastName } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.dateOfBirth !== undefined ? { dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null } : {}),
        ...(dto.gender !== undefined ? { gender: dto.gender } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...(dto.courseId !== undefined ? { course: { connect: { id: dto.courseId } } } : {}),
        ...(dto.branchId !== undefined ? { branch: { connect: { id: dto.branchId } } } : {}),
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

      const res = await admissionsRepository.update(id, updateData, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'edit',
        module: 'admissions',
        targetId: id,
        oldData: current as unknown as Record<string, unknown>,
        newData: res as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Review application (approve, reject, request documents, under_review).
   */
  async review(id: string, dto: ReviewApplicationDto, userId: string, ipAddress?: string, userAgent?: string) {
    const current = await this.resolveAndAuthorizeAdmission(id, userId);

    if (dto.status === 'rejected' && (!dto.rejectionReason || !dto.rejectionReason.trim())) {
      throw ApiError.badRequest('Rejection reason is mandatory when rejecting an application.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: Prisma.AdmissionUpdateInput = {
        status: dto.status,
        rejectionReason: dto.status === 'rejected' ? dto.rejectionReason : null,
        ...(dto.notes ? { notes: dto.notes } : {}),
        ...(dto.status === 'approved'
          ? {
              approvedBy: { connect: { id: userId } },
              approvedAt: new Date(),
            }
          : {}),
      };

      const res = await admissionsRepository.update(id, updateData, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: dto.status === 'approved' ? 'approve' : dto.status === 'rejected' ? 'reject' : 'edit',
        module: 'admissions',
        targetId: id,
        oldData: { status: current.status },
        newData: { status: dto.status, rejectionReason: dto.rejectionReason },
        ipAddress,
        userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Confirm admission and assign ADM-YYYY-BRANCH-XXXX code.
   */
  async confirm(id: string, dto: ConfirmAdmissionDto, userId: string, ipAddress?: string, userAgent?: string) {
    const current = await this.resolveAndAuthorizeAdmission(id, userId);

    if (current.status !== 'approved') {
      throw ApiError.badRequest('Application must be approved before admission can be confirmed.');
    }

    const confirmed = await prisma.$transaction(async (tx) => {
      const admissionNo = await this.generateUniqueAdmissionCode(current.branchId, tx);

      const res = await admissionsRepository.update(
        id,
        {
          status: 'confirmed',
          admissionNo,
          confirmedAt: new Date(),
          ...(dto.notes ? { notes: dto.notes } : {}),
        },
        tx,
      );

      await recordAuditLogInTx(tx, {
        userId,
        action: 'edit',
        module: 'admissions',
        targetId: id,
        oldData: { status: current.status },
        newData: { status: 'confirmed', admissionNo },
        ipAddress,
        userAgent,
      });

      return res;
    });

    return confirmed;
  }

  /**
   * Idempotent conversion of approved/confirmed application to a registered student.
   * Migrates verified documents and marks admission as converted.
   */
  async convertToStudent(
    id: string,
    dto: ConvertToStudentDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const admission = await this.resolveAndAuthorizeAdmission(id, userId);

    // 1. Idempotency Check: if already converted, return existing student immediately
    if (admission.studentId) {
      const existingStudent = await prisma.student.findUnique({
        where: { id: admission.studentId },
        include: {
          addresses: true,
          documents: true,
          guardians: true,
        },
      });

      if (existingStudent) {
        return {
          message: 'Admission has already been converted to a student.',
          student: existingStudent,
          admission,
          alreadyConverted: true,
        };
      }
    }

    // 2. Pre-condition: must be approved or confirmed
    if (!['approved', 'confirmed'].includes(admission.status)) {
      throw ApiError.badRequest(
        `Cannot convert application to student from status "${admission.status}". It must be approved or confirmed first.`,
      );
    }

    // 3. Atomic conversion transaction
    const result = await prisma.$transaction(async (tx) => {
      // Generate Stage 6 unique student code (VAT-YYYY-BRANCH-XXXX)
      const studentCode = await studentsService.generateUniqueStudentCode(admission.branchId, tx);

      // Create student record
      const student = await tx.student.create({
        data: {
          studentCode,
          firstName: admission.firstName,
          lastName: admission.lastName,
          email: admission.email,
          phone: admission.phone,
          dateOfBirth: admission.dateOfBirth,
          gender: admission.gender,
          bloodGroup: dto.bloodGroup || null,
          category: dto.category || null,
          registrationDate: new Date(),
          admissionDate: new Date(),
          branchId: admission.branchId,
          admissionBranchId: admission.branchId,
          universityId: admission.universityId,
          collegeId: admission.collegeId,
          courseId: admission.courseId,
          academicSessionId: admission.academicSessionId,
          intakeId: admission.intakeId,
          status: 'admitted',
          isActive: true,
          ...(dto.addressLine1
            ? {
                addresses: {
                  create: {
                    type: 'permanent',
                    addressLine1: dto.addressLine1,
                    city: dto.city || 'N/A',
                    state: dto.state || 'N/A',
                    pincode: dto.pincode || '000000',
                    isPrimary: true,
                  },
                },
              }
            : {}),
        },
      });

      // Migrate verified application documents to student documents
      const appDocs = await tx.applicationDocument.findMany({
        where: { admissionId: id, status: 'verified' },
      });

      for (const doc of appDocs) {
        await tx.document.create({
          data: {
            studentId: student.id,
            name: doc.name,
            type: doc.type,
            filePath: doc.filePath,
            mimeType: doc.mimeType,
            size: doc.size,
            status: 'verified',
            verifiedAt: doc.verifiedAt || new Date(),
            verifiedById: doc.verifiedById || userId,
          },
        });
      }

      // Update admission with student link and converted status
      const updatedAdmission = await tx.admission.update({
        where: { id },
        data: {
          studentId: student.id,
          status: 'converted',
          convertedAt: new Date(),
        },
      });

      // Update linked lead if applicable
      if (admission.leadId) {
        await tx.lead.update({
          where: { id: admission.leadId },
          data: { status: 'admitted' },
        });
      }

      await recordAuditLogInTx(tx, {
        userId,
        action: 'create',
        module: 'students',
        targetId: student.id,
        newData: student as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      await recordAuditLogInTx(tx, {
        userId,
        action: 'edit',
        module: 'admissions',
        targetId: id,
        oldData: { status: admission.status },
        newData: { status: 'converted', studentId: student.id },
        ipAddress,
        userAgent,
      });

      return {
        message: 'Student converted successfully.',
        student,
        admission: updatedAdmission,
        alreadyConverted: false,
      };
    });

    // Multi-channel Admission Confirmation dispatch (WhatsApp + Email + Manager Alert)
    notificationTriggersService
      .triggerAdmissionConfirmation({
        studentId: result.student.id,
        admissionId: id,
        branchId: admission.branchId,
      })
      .catch((err) => {
        logger.warn(`Admission notification trigger warning: ${err.message}`);
      });

    return result;
  }

  /**
   * Add document to application.
   */
  async addDocument(
    admissionId: string,
    dto: CreateApplicationDocumentDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const admission = await this.resolveAndAuthorizeAdmission(admissionId, userId);

    const doc = await prisma.$transaction(async (tx) => {
      const created = await admissionsRepository.createDocument(
        {
          admission: { connect: { id: admissionId } },
          name: dto.name,
          type: dto.type,
          filePath: dto.filePath,
          mimeType: dto.mimeType,
          size: dto.size,
          status: 'pending',
        },
        tx,
      );

      // If application was draft, move it to under_review
      if (admission.status === 'draft') {
        await admissionsRepository.update(admissionId, { status: 'under_review' }, tx);
      }

      await recordAuditLogInTx(tx, {
        userId,
        action: 'create',
        module: 'documents',
        targetId: created.id,
        newData: created as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return created;
    });

    return doc;
  }

  /**
   * Verify or reject application document.
   */
  async verifyDocument(
    admissionId: string,
    documentId: string,
    dto: VerifyApplicationDocumentDto,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    await this.resolveAndAuthorizeAdmission(admissionId, userId);

    const doc = await admissionsRepository.findDocumentById(documentId);
    if (!doc || doc.admission.id !== admissionId) {
      throw ApiError.notFound('Application document not found.');
    }

    if (dto.status === 'rejected' && (!dto.rejectionReason || !dto.rejectionReason.trim())) {
      throw ApiError.badRequest('Rejection reason is required when rejecting a document.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await admissionsRepository.updateDocument(
        documentId,
        {
          status: dto.status,
          verifiedBy: { connect: { id: userId } },
          verifiedAt: new Date(),
          rejectionReason: dto.status === 'rejected' ? dto.rejectionReason : null,
        },
        tx,
      );

      // If document rejected, update application status to documents_pending if not already rejected
      if (dto.status === 'rejected') {
        const admission = await tx.admission.findUnique({
          where: { id: admissionId },
          select: { status: true },
        });
        if (admission && !['rejected', 'confirmed', 'converted'].includes(admission.status)) {
          await admissionsRepository.update(admissionId, { status: 'documents_pending' }, tx);
        }
      }

      await recordAuditLogInTx(tx, {
        userId,
        action: dto.status === 'verified' ? 'approve' : 'reject',
        module: 'documents',
        targetId: documentId,
        newData: res as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Delete application document.
   */
  async deleteDocument(
    admissionId: string,
    documentId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    await this.resolveAndAuthorizeAdmission(admissionId, userId);

    const doc = await admissionsRepository.findDocumentById(documentId);
    if (!doc || doc.admission.id !== admissionId) {
      throw ApiError.notFound('Application document not found.');
    }

    await prisma.$transaction(async (tx) => {
      await admissionsRepository.deleteDocument(documentId, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'delete',
        module: 'documents',
        targetId: documentId,
        oldData: doc as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });
    });

    return { id: documentId };
  }

  /**
   * Get all documents for an application.
   */
  async getDocuments(admissionId: string, userId: string) {
    await this.resolveAndAuthorizeAdmission(admissionId, userId);
    return admissionsRepository.getDocuments(admissionId);
  }

  /**
   * CRM Dashboard metrics.
   */
  async getDashboardMetrics(userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    return admissionsRepository.getDashboardMetrics(authorizedBranches);
  }

  /**
   * Soft delete application.
   */
  async delete(id: string, userId: string, ipAddress?: string, userAgent?: string) {
    const current = await this.resolveAndAuthorizeAdmission(id, userId);

    await prisma.$transaction(async (tx) => {
      await admissionsRepository.softDelete(id, tx);

      await recordAuditLogInTx(tx, {
        userId,
        action: 'delete',
        module: 'admissions',
        targetId: id,
        oldData: current as unknown as Record<string, unknown>,
        ipAddress,
        userAgent,
      });
    });

    return { id };
  }
}

export const admissionsService = new AdmissionsService();
