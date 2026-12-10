// ============================================================
//  src/modules/reports/reports.repository.ts
//  Database aggregations and queries for Centralized Reporting.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import {
  StudentReportFilter,
  AdmissionReportFilter,
  FinanceReportFilter,
  OperationsReportFilter,
} from './reports.types';

export class ReportsRepository {
  // ─── Student Reports ──────────────────────────────────────
  async getStudentReport(filter: StudentReportFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.StudentWhereInput = { deletedAt: null };

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }
    if (filter.branchId) where.branchId = filter.branchId;
    if (filter.courseId) where.courseId = filter.courseId;
    if (filter.academicSessionId) where.academicSessionId = filter.academicSessionId;
    if (filter.status) where.status = filter.status;

    if (filter.search) {
      where.OR = [
        { studentCode: { contains: filter.search } },
        { firstName: { contains: filter.search } },
        { lastName: { contains: filter.search } },
        { phone: { contains: filter.search } },
        { email: { contains: filter.search } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, students, statusDistribution] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { id: true, name: true, code: true } },
          course: { select: { id: true, name: true, code: true } },
          academicSession: { select: { id: true, name: true, code: true } },
        },
      }),
      prisma.student.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
    ]);

    return { total, students, statusDistribution };
  }

  // ─── Admission CRM Reports ────────────────────────────────
  async getAdmissionReport(filter: AdmissionReportFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.LeadWhereInput = { deletedAt: null };

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }
    if (filter.branchId) where.branchId = filter.branchId;
    if (filter.source) where.source = filter.source;
    if (filter.status) where.status = filter.status;
    if (filter.assignedToId) where.assignedToId = filter.assignedToId;

    if (filter.fromDate || filter.toDate) {
      where.createdAt = {};
      if (filter.fromDate) where.createdAt.gte = new Date(filter.fromDate);
      if (filter.toDate) where.createdAt.lte = new Date(filter.toDate);
    }

    if (filter.search) {
      where.OR = [
        { leadNo: { contains: filter.search } },
        { firstName: { contains: filter.search } },
        { lastName: { contains: filter.search } },
        { phone: { contains: filter.search } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, leads, sourceBreakdown, statusBreakdown] = await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { id: true, name: true, code: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.lead.groupBy({
        by: ['source'],
        where,
        _count: { _all: true },
      }),
      prisma.lead.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
    ]);

    return { total, leads, sourceBreakdown, statusBreakdown };
  }

  // ─── Financial Reports ────────────────────────────────────
  async getFinanceReport(filter: FinanceReportFilter, authorizedBranches?: string[] | null) {
    const paymentWhere: Prisma.PaymentWhereInput = {};

    if (authorizedBranches && authorizedBranches.length > 0) {
      paymentWhere.branchId = { in: authorizedBranches };
    }
    if (filter.branchId) paymentWhere.branchId = filter.branchId;
    if (filter.method) paymentWhere.method = filter.method;
    if (filter.status) paymentWhere.status = filter.status;

    if (filter.fromDate || filter.toDate) {
      paymentWhere.paymentDate = {};
      if (filter.fromDate) paymentWhere.paymentDate.gte = new Date(filter.fromDate);
      if (filter.toDate) paymentWhere.paymentDate.lte = new Date(filter.toDate);
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [totalPayments, payments, methodBreakdown] = await Promise.all([
      prisma.payment.count({ where: paymentWhere }),
      prisma.payment.findMany({
        where: paymentWhere,
        skip,
        take: limit,
        orderBy: { paymentDate: 'desc' },
        include: {
          student: { select: { id: true, studentCode: true, firstName: true, lastName: true } },
          branch: { select: { id: true, name: true, code: true } },
          receipt: true,
        },
      }),
      prisma.payment.groupBy({
        by: ['method'],
        where: { ...paymentWhere, status: 'successful' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    // Calculate Outstanding Aging Buckets
    const now = new Date();
    const day30Ago = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const day60Ago = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const day90Ago = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

    const baseOverdueWhere: Prisma.FeeInstallmentWhereInput = {
      status: { in: ['pending', 'partially_paid'] },
      outstandingAmount: { gt: 0 },
    };
    if (authorizedBranches && authorizedBranches.length > 0) {
      baseOverdueWhere.allocation = { branchId: { in: authorizedBranches } };
    }
    if (filter.branchId) {
      baseOverdueWhere.allocation = { branchId: filter.branchId };
    }

    const [bucket0to30, bucket31to60, bucket61to90, bucket90Plus] = await Promise.all([
      prisma.feeInstallment.aggregate({
        where: { ...baseOverdueWhere, dueDate: { lt: now, gte: day30Ago } },
        _sum: { outstandingAmount: true },
        _count: { _all: true },
      }),
      prisma.feeInstallment.aggregate({
        where: { ...baseOverdueWhere, dueDate: { lt: day30Ago, gte: day60Ago } },
        _sum: { outstandingAmount: true },
        _count: { _all: true },
      }),
      prisma.feeInstallment.aggregate({
        where: { ...baseOverdueWhere, dueDate: { lt: day60Ago, gte: day90Ago } },
        _sum: { outstandingAmount: true },
        _count: { _all: true },
      }),
      prisma.feeInstallment.aggregate({
        where: { ...baseOverdueWhere, dueDate: { lt: day90Ago } },
        _sum: { outstandingAmount: true },
        _count: { _all: true },
      }),
    ]);

    const agingSummary = {
      currentOverdue_0_30: Number(bucket0to30._sum.outstandingAmount ?? 0),
      count_0_30: bucket0to30._count._all,
      overdue_31_60: Number(bucket31to60._sum.outstandingAmount ?? 0),
      count_31_60: bucket31to60._count._all,
      overdue_61_90: Number(bucket61to90._sum.outstandingAmount ?? 0),
      count_61_90: bucket61to90._count._all,
      overdue_90_plus: Number(bucket90Plus._sum.outstandingAmount ?? 0),
      count_90_plus: bucket90Plus._count._all,
      totalOverdue:
        Number(bucket0to30._sum.outstandingAmount ?? 0) +
        Number(bucket31to60._sum.outstandingAmount ?? 0) +
        Number(bucket61to90._sum.outstandingAmount ?? 0) +
        Number(bucket90Plus._sum.outstandingAmount ?? 0),
    };

    return { totalPayments, payments, methodBreakdown, agingSummary };
  }

  // ─── Operational Reports ──────────────────────────────────
  async getOperationsReport(filter: OperationsReportFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.AuditLogWhereInput = {};

    if (filter.module) where.module = filter.module;
    if (filter.action) where.action = filter.action;

    if (filter.fromDate || filter.toDate) {
      where.createdAt = {};
      if (filter.fromDate) where.createdAt.gte = new Date(filter.fromDate);
      if (filter.toDate) where.createdAt.lte = new Date(filter.toDate);
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
    ]);

    return { total, logs };
  }

  // ─── Export Jobs ──────────────────────────────────────────
  async createExportJob(data: {
    reportType: string;
    format: string;
    fileName: string;
    requestedById: string;
    branchId?: string;
    expiresAt: Date;
  }) {
    return prisma.reportExport.create({
      data: {
        ...data,
        status: 'pending',
      },
    });
  }

  async findExportJobById(id: string) {
    return prisma.reportExport.findUnique({
      where: { id },
      include: {
        requestedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        branch: { select: { id: true, name: true, code: true } },
      },
    });
  }

  async updateExportJob(
    id: string,
    data: {
      status: string;
      filePath?: string;
      fileSize?: number;
      rowCount?: number;
      errorReason?: string;
      completedAt?: Date;
    },
  ) {
    return prisma.reportExport.update({
      where: { id },
      data,
    });
  }
}

export const reportsRepository = new ReportsRepository();
