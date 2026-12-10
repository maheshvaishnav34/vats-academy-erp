// ============================================================
//  src/modules/dashboard/dashboard.repository.ts
//  Database aggregations for role-tailored dashboards.
// ============================================================

import { prisma } from '../../config/database';
import {
  AdminDashboardMetrics,
  BranchDashboardMetrics,
  CounsellorDashboardMetrics,
  AccountantDashboardMetrics,
  StudentDashboardMetrics,
} from './dashboard.types';

export class DashboardRepository {
  // ─── Super Admin Dashboard ────────────────────────────────
  async getAdminMetrics(): Promise<AdminDashboardMetrics> {
    const [
      totalStudents,
      totalLeads,
      totalApplications,
      totalBranches,
      activeBranches,
      collectionSum,
      outstandingSum,
      recentAdmissionsData,
    ] = await Promise.all([
      prisma.student.count({ where: { deletedAt: null } }),
      prisma.lead.count({ where: { deletedAt: null } }),
      prisma.admission.count({ where: { deletedAt: null } }),
      prisma.branch.count({ where: { deletedAt: null } }),
      prisma.branch.count({ where: { deletedAt: null, isActive: true } }),
      prisma.payment.aggregate({
        where: { status: 'successful' },
        _sum: { amount: true },
      }),
      prisma.studentFeeAllocation.aggregate({
        where: { status: { in: ['active', 'partially_paid'] } },
        _sum: { outstandingAmount: true },
      }),
      prisma.admission.findMany({
        where: { deletedAt: null, status: 'confirmed' },
        take: 5,
        orderBy: { confirmedAt: 'desc' },
        include: {
          course: { select: { name: true } },
          branch: { select: { name: true } },
        },
      }),
    ]);

    const recentAdmissions = recentAdmissionsData.map((a) => ({
      id: a.id,
      admissionNo: a.admissionNo,
      firstName: a.firstName,
      lastName: a.lastName,
      courseName: a.course?.name ?? 'N/A',
      branchName: a.branch?.name ?? 'N/A',
      confirmedAt: a.confirmedAt,
    }));

    return {
      totalStudents,
      totalLeads,
      totalApplications,
      totalCollections: Number(collectionSum._sum.amount ?? 0),
      totalOutstanding: Number(outstandingSum._sum.outstandingAmount ?? 0),
      totalBranches,
      activeBranches,
      recentAdmissions,
    };
  }

  // ─── Branch Manager Dashboard ─────────────────────────────
  async getBranchMetrics(branchId: string): Promise<BranchDashboardMetrics> {
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { name: true, code: true },
    });

    const [
      studentCount,
      activeLeadsCount,
      collectionSum,
      overdueSum,
      pendingDocumentsCount,
    ] = await Promise.all([
      prisma.student.count({ where: { branchId, deletedAt: null } }),
      prisma.lead.count({
        where: { branchId, deletedAt: null, status: { in: ['new', 'contacted', 'counselled'] } },
      }),
      prisma.payment.aggregate({
        where: { branchId, status: 'successful' },
        _sum: { amount: true },
      }),
      prisma.feeInstallment.aggregate({
        where: {
          allocation: { branchId },
          status: { in: ['pending', 'partially_paid'] },
          dueDate: { lt: new Date() },
        },
        _sum: { outstandingAmount: true },
      }),
      prisma.document.count({
        where: { student: { branchId }, status: 'uploaded' },
      }),
    ]);

    return {
      branchId,
      branchName: branch?.name ?? 'Branch',
      branchCode: branch?.code ?? '',
      studentCount,
      activeLeadsCount,
      totalCollections: Number(collectionSum._sum.amount ?? 0),
      overdueAmount: Number(overdueSum._sum.outstandingAmount ?? 0),
      pendingDocumentsCount,
    };
  }

  // ─── Counsellor Dashboard ─────────────────────────────────
  async getCounsellorMetrics(counsellorId: string, authorizedBranches?: string[] | null): Promise<CounsellorDashboardMetrics> {
    const branchFilter = authorizedBranches && authorizedBranches.length > 0 ? { in: authorizedBranches } : undefined;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const [
      assignedLeadsCount,
      followUpsTodayCount,
      overdueFollowUpsCount,
      counsellingSessionsCount,
      confirmedAdmissionsCount,
    ] = await Promise.all([
      prisma.lead.count({
        where: {
          assignedToId: counsellorId,
          deletedAt: null,
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.leadFollowUp.count({
        where: {
          counsellorId,
          scheduledAt: { gte: startOfDay, lte: endOfDay },
          status: 'scheduled',
        },
      }),
      prisma.leadFollowUp.count({
        where: {
          counsellorId,
          scheduledAt: { lt: startOfDay },
          status: 'scheduled',
        },
      }),
      prisma.counsellingSession.count({
        where: {
          counsellorId,
        },
      }),
      prisma.admission.count({
        where: {
          lead: { assignedToId: counsellorId },
          status: 'confirmed',
          deletedAt: null,
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
    ]);

    return {
      counsellorId,
      assignedLeadsCount,
      followUpsTodayCount,
      overdueFollowUpsCount,
      counsellingSessionsCount,
      confirmedAdmissionsCount,
    };
  }

  // ─── Accountant Dashboard ─────────────────────────────────
  async getAccountantMetrics(authorizedBranches?: string[] | null): Promise<AccountantDashboardMetrics> {
    const branchFilter = authorizedBranches && authorizedBranches.length > 0 ? { in: authorizedBranches } : undefined;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      todayCollectionSum,
      pendingVerificationsCount,
      overdueInstallmentsCount,
      pendingRefundsCount,
      recentInvoicesCount,
    ] = await Promise.all([
      prisma.payment.aggregate({
        where: {
          status: 'successful',
          paymentDate: { gte: startOfToday },
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
        _sum: { amount: true },
      }),
      prisma.payment.count({
        where: {
          status: { in: ['pending_verification', 'initiated'] },
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.feeInstallment.count({
        where: {
          status: { in: ['pending', 'partially_paid'] },
          dueDate: { lt: new Date() },
          ...(branchFilter ? { allocation: { branchId: branchFilter } } : {}),
        },
      }),
      prisma.refund.count({
        where: {
          status: 'requested',
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
      prisma.invoice.count({
        where: {
          status: 'issued',
          createdAt: { gte: startOfToday },
          ...(branchFilter ? { branchId: branchFilter } : {}),
        },
      }),
    ]);

    return {
      todayCollections: Number(todayCollectionSum._sum.amount ?? 0),
      pendingVerificationsCount,
      overdueInstallmentsCount,
      pendingRefundsCount,
      recentInvoicesCount,
    };
  }

  // ─── Student Dashboard ────────────────────────────────────
  async getStudentMetrics(userId: string): Promise<StudentDashboardMetrics | null> {
    const student = await prisma.student.findFirst({
      where: { userId, deletedAt: null },
      include: {
        branch: { select: { name: true } },
        course: { select: { name: true } },
        feeAllocations: {
          include: {
            installments: {
              where: { status: { in: ['pending', 'partially_paid'] } },
              orderBy: { dueDate: 'asc' },
            },
          },
        },
      },
    });

    if (!student) {
      return null;
    }

    const totalAllocated = student.feeAllocations.reduce((sum, a) => sum + Number(a.netAmount), 0);
    const totalPaid = student.feeAllocations.reduce((sum, a) => sum + Number(a.paidAmount), 0);
    const totalOutstanding = student.feeAllocations.reduce((sum, a) => sum + Number(a.outstandingAmount), 0);

    const allPendingInstallments = student.feeAllocations.flatMap((a) => a.installments);
    allPendingInstallments.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    const nextDueDate = allPendingInstallments.length > 0 ? allPendingInstallments[0]!.dueDate : null;

    const unreadNotificationsCount = await prisma.notification.count({
      where: { userId, isRead: false },
    });

    return {
      studentId: student.id,
      studentCode: student.studentCode,
      studentName: `${student.firstName} ${student.lastName}`,
      courseName: student.course?.name ?? null,
      branchName: student.branch.name,
      totalAllocated,
      totalPaid,
      totalOutstanding,
      nextDueDate,
      unreadNotificationsCount,
    };
  }
}

export const dashboardRepository = new DashboardRepository();
