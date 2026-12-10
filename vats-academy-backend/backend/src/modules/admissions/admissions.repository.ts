// ============================================================
//  src/modules/admissions/admissions.repository.ts
//  Database access layer for the Admission CRM & Application module.
// ============================================================

import { prisma } from '../../config/database';
import {
  AdmissionsFilter,
  AdmissionDashboardMetrics,
} from './admissions.types';
import { Prisma } from '@prisma/client';

export class AdmissionsRepository {
  /**
   * Concurrency-safe atomic sequence generation for applicationNo and admissionNo.
   */
  async getNextSequence(
    branchId: string,
    year: number,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<number> {
    const sequence = await client.applicationCodeSequence.upsert({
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
   * Build Prisma where input from AdmissionsFilter.
   */
  private buildWhereClause(filter: AdmissionsFilter): Prisma.AdmissionWhereInput {
    const where: Prisma.AdmissionWhereInput = {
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

    if (filter.leadId) {
      where.leadId = filter.leadId;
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
        { applicationNo: { contains: q } },
        { admissionNo: { contains: q } },
        { firstName: { contains: q } },
        { lastName: { contains: q } },
        { phone: { contains: q } },
        { email: { contains: q } },
      ];
    }

    return where;
  }

  /**
   * List applications with pagination and filters.
   */
  async findMany(filter: AdmissionsFilter) {
    const where = this.buildWhereClause(filter);
    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const skip = (page - 1) * limit;

    const sortBy = filter.sortBy || 'createdAt';
    const sortOrder = filter.sortOrder || 'desc';

    return prisma.admission.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
        university: { select: { id: true, name: true, code: true } },
        college: { select: { id: true, name: true, code: true } },
        academicSession: { select: { id: true, name: true } },
        intake: { select: { id: true, name: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        student: { select: { id: true, studentCode: true } },
        lead: { select: { id: true, leadNo: true } },
      },
    });
  }

  /**
   * Count applications matching filter conditions.
   */
  async count(filter: AdmissionsFilter): Promise<number> {
    const where = this.buildWhereClause(filter);
    return prisma.admission.count({ where });
  }

  /**
   * Find single admission / application by ID with full relations.
   */
  async findById(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.admission.findFirst({
      where: { id, deletedAt: null },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true, level: true, fees: true } },
        university: { select: { id: true, name: true, code: true } },
        college: { select: { id: true, name: true, code: true } },
        academicSession: { select: { id: true, name: true } },
        intake: { select: { id: true, name: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        student: { select: { id: true, studentCode: true, firstName: true, lastName: true } },
        lead: { select: { id: true, leadNo: true, phone: true } },
        applicationDocuments: {
          orderBy: { createdAt: 'asc' },
          include: {
            verifiedBy: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
    });
  }

  /**
   * Create new admission / application record.
   */
  async create(
    data: Prisma.AdmissionCreateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.admission.create({
      data,
      include: {
        branch: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
    });
  }

  /**
   * Update admission / application record.
   */
  async update(
    id: string,
    data: Prisma.AdmissionUpdateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.admission.update({
      where: { id },
      data,
      include: {
        branch: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Soft delete application.
   */
  async softDelete(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.admission.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Add application document.
   */
  async createDocument(
    data: Prisma.ApplicationDocumentCreateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.applicationDocument.create({
      data,
    });
  }

  /**
   * Find application document by ID.
   */
  async findDocumentById(id: string) {
    return prisma.applicationDocument.findUnique({
      where: { id },
      include: {
        admission: { select: { id: true, branchId: true } },
      },
    });
  }

  /**
   * Update application document.
   */
  async updateDocument(
    id: string,
    data: Prisma.ApplicationDocumentUpdateInput,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.applicationDocument.update({
      where: { id },
      data,
      include: {
        verifiedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Delete application document.
   */
  async deleteDocument(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.applicationDocument.delete({
      where: { id },
    });
  }

  /**
   * Get all documents for an application.
   */
  async getDocuments(admissionId: string) {
    return prisma.applicationDocument.findMany({
      where: { admissionId },
      orderBy: { createdAt: 'asc' },
      include: {
        verifiedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  /**
   * Aggregate CRM dashboard metrics.
   */
  async getDashboardMetrics(accessibleBranchIds: string[] | null): Promise<AdmissionDashboardMetrics> {
    const branchFilter = accessibleBranchIds ? { in: accessibleBranchIds } : undefined;

    const [
      totalLeads,
      newLeads,
      counselledLeads,
      totalApplications,
      pendingReviewApplications,
      approvedApplications,
      confirmedAdmissions,
      convertedStudents,
    ] = await Promise.all([
      prisma.lead.count({
        where: {
          deletedAt: null,
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.lead.count({
        where: {
          deletedAt: null,
          status: 'new',
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.lead.count({
        where: {
          deletedAt: null,
          status: { in: ['counselled', 'application_created', 'admitted'] },
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.admission.count({
        where: {
          deletedAt: null,
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.admission.count({
        where: {
          deletedAt: null,
          status: { in: ['submitted', 'under_review', 'documents_pending'] },
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.admission.count({
        where: {
          deletedAt: null,
          status: 'approved',
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.admission.count({
        where: {
          deletedAt: null,
          status: 'confirmed',
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.admission.count({
        where: {
          deletedAt: null,
          status: 'converted',
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
    ]);

    const conversionRate = totalLeads > 0 ? Number(((convertedStudents / totalLeads) * 100).toFixed(2)) : 0;

    return {
      totalLeads,
      newLeads,
      counselledLeads,
      totalApplications,
      pendingReviewApplications,
      approvedApplications,
      confirmedAdmissions,
      convertedStudents,
      conversionRate,
    };
  }
}

export const admissionsRepository = new AdmissionsRepository();
