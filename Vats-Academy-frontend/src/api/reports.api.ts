import { apiClient, unwrap } from './axiosInstance';
import { ExportJob } from '../types/models.types';

export interface StudentReportFilterParams {
  branchId?: string;
  courseId?: string;
  academicSessionId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdmissionReportFilterParams {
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

export interface FinanceReportFilterParams {
  branchId?: string;
  method?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface OperationsReportFilterParams {
  branchId?: string;
  module?: string;
  action?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export const reportsApi = {
  /* ─── Dashboards ─────────────────────────────────────────── */
  getAdminDashboard: async (): Promise<any> => {
    return unwrap(apiClient.get('/dashboard/admin'));
  },

  getBranchDashboard: async (params?: { branchId?: string; dateFrom?: string; dateTo?: string }): Promise<any> => {
    return unwrap(apiClient.get('/dashboard/branch', { params }));
  },

  getCounsellorDashboard: async (): Promise<any> => {
    return unwrap(apiClient.get('/dashboard/counsellor'));
  },

  getAccountantDashboard: async (): Promise<any> => {
    return unwrap(apiClient.get('/dashboard/accountant'));
  },

  getStudentDashboard: async (): Promise<any> => {
    return unwrap(apiClient.get('/dashboard/student'));
  },

  /* ─── Reports ────────────────────────────────────────────── */
  getStudentReport: async (params?: StudentReportFilterParams): Promise<any> => {
    return unwrap(apiClient.get('/reports/students', { params }));
  },

  exportStudentsCsv: async (params?: StudentReportFilterParams): Promise<Blob> => {
    const res = await apiClient.get('/reports/students/export', { params, responseType: 'blob' });
    return res.data;
  },

  getAdmissionReport: async (params?: AdmissionReportFilterParams): Promise<any> => {
    return unwrap(apiClient.get('/reports/admissions', { params }));
  },

  exportAdmissionsCsv: async (params?: AdmissionReportFilterParams): Promise<Blob> => {
    const res = await apiClient.get('/reports/admissions/export', { params, responseType: 'blob' });
    return res.data;
  },

  getFinanceReport: async (params?: FinanceReportFilterParams): Promise<any> => {
    return unwrap(apiClient.get('/reports/finances', { params }));
  },

  exportFinancesCsv: async (params?: FinanceReportFilterParams): Promise<Blob> => {
    const res = await apiClient.get('/reports/finances/export', { params, responseType: 'blob' });
    return res.data;
  },

  getOperationsReport: async (params?: OperationsReportFilterParams): Promise<any> => {
    return unwrap(apiClient.get('/reports/operations', { params }));
  },

  /* ─── Export Jobs ────────────────────────────────────────── */
  createExportJob: async (data: {
    reportType: 'students' | 'admissions' | 'finances' | 'operations' | string;
    format?: 'csv' | 'xlsx' | 'pdf' | string;
    branchId?: string;
    filters?: Record<string, unknown>;
  }): Promise<ExportJob> => {
    return unwrap(
      apiClient.post('/reports/export-jobs', {
        ...data,
        reportType: data.reportType.toLowerCase(),
        format: (data.format || 'csv').toLowerCase(),
      })
    );
  },

  getExportJob: async (id: string): Promise<ExportJob> => {
    return unwrap(apiClient.get(`/reports/export-jobs/${id}`));
  },

  downloadExportJob: async (id: string): Promise<Blob> => {
    const res = await apiClient.get(`/reports/export-jobs/${id}/download`, { responseType: 'blob' });
    return res.data;
  },
};
