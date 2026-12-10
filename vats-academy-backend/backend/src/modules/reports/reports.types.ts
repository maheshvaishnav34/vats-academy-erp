// ============================================================
//  src/modules/reports/reports.types.ts
//  Types and interfaces for the Reports module.
// ============================================================

export interface StudentReportFilter {
  branchId?: string;
  courseId?: string;
  academicSessionId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdmissionReportFilter {
  branchId?: string;
  source?: string;
  status?: string;
  assignedToId?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface FinanceReportFilter {
  branchId?: string;
  method?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface OperationsReportFilter {
  branchId?: string;
  module?: string;
  action?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface CreateExportJobDto {
  reportType: 'students' | 'admissions' | 'finances' | 'operations';
  format?: 'csv' | 'xlsx' | 'pdf';
  branchId?: string;
  filters?: Record<string, unknown>;
}
