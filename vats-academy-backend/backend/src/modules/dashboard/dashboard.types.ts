// ============================================================
//  src/modules/dashboard/dashboard.types.ts
//  Types and interfaces for Multi-Role Dashboards.
// ============================================================

export interface AdminDashboardMetrics {
  totalStudents: number;
  totalLeads: number;
  totalApplications: number;
  totalCollections: number;
  totalOutstanding: number;
  totalBranches: number;
  activeBranches: number;
  recentAdmissions: Array<{
    id: string;
    admissionNo: string | null;
    firstName: string;
    lastName: string;
    courseName: string;
    branchName: string;
    confirmedAt: Date | null;
  }>;
}

export interface BranchDashboardMetrics {
  branchId: string;
  branchName: string;
  branchCode: string;
  studentCount: number;
  activeLeadsCount: number;
  totalCollections: number;
  overdueAmount: number;
  pendingDocumentsCount: number;
}

export interface CounsellorDashboardMetrics {
  counsellorId: string;
  assignedLeadsCount: number;
  followUpsTodayCount: number;
  overdueFollowUpsCount: number;
  counsellingSessionsCount: number;
  confirmedAdmissionsCount: number;
}

export interface AccountantDashboardMetrics {
  todayCollections: number;
  pendingVerificationsCount: number;
  overdueInstallmentsCount: number;
  pendingRefundsCount: number;
  recentInvoicesCount: number;
}

export interface StudentDashboardMetrics {
  studentId: string;
  studentCode: string;
  studentName: string;
  courseName: string | null;
  branchName: string;
  totalAllocated: number;
  totalPaid: number;
  totalOutstanding: number;
  nextDueDate: Date | null;
  unreadNotificationsCount: number;
}
