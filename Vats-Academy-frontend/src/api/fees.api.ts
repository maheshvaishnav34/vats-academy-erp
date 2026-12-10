import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import {
  FeeStructure,
  FeeCategory,
  StudentFeeAllocation,
  Invoice,
  Payment,
  Receipt,
  Refund,
} from '../types/models.types';
import { PaginatedResult } from '../types/api.types';

export interface FeeStructureFilterParams {
  search?: string;
  courseId?: string;
  academicSessionId?: string;
  branchId?: string;
  isActive?: boolean | string;
  page?: number;
  limit?: number;
}

export interface FeeAllocationFilterParams {
  studentId?: string;
  branchId?: string;
  status?: string;
  feeStructureId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaymentFilterParams {
  studentId?: string;
  branchId?: string;
  status?: string;
  method?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface ReceiptFilterParams {
  paymentId?: string;
  studentId?: string;
  branchId?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface RefundFilterParams {
  studentId?: string;
  paymentId?: string;
  branchId?: string;
  status?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export const feesApi = {
  /* ─── Categories ─────────────────────────────────────────── */
  getCategories: async (params?: { search?: string; isActive?: string | boolean; page?: number; limit?: number }): Promise<FeeCategory[]> => {
    const res = await apiClient.get('/fee-structures/categories', { params });
    // Support both direct array and paginated format
    if (res.data?.data?.items) return res.data.data.items;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return unwrap(Promise.resolve(res));
  },

  createCategory: async (data: { name: string; code?: string; description?: string; isActive?: boolean }): Promise<FeeCategory> => {
    const payload = {
      name: data.name,
      code: data.code || data.name.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20),
      description: data.description || undefined,
      isActive: data.isActive ?? true,
    };
    return unwrap(apiClient.post('/fee-structures/categories', payload));
  },

  updateCategory: async (id: string, data: Partial<FeeCategory>): Promise<FeeCategory> => {
    return unwrap(apiClient.patch(`/fee-structures/categories/${id}`, data));
  },

  /* ─── Fee Structures ─────────────────────────────────────── */
  getStructures: async (params?: FeeStructureFilterParams): Promise<PaginatedResult<FeeStructure>> => {
    return unwrapPaginated(apiClient.get('/fee-structures', { params }));
  },

  getStructureById: async (id: string): Promise<FeeStructure> => {
    return unwrap(apiClient.get(`/fee-structures/${id}`));
  },

  createStructure: async (data: {
    code?: string;
    name: string;
    description?: string;
    courseId?: string;
    academicSessionId?: string;
    branchId?: string;
    currency?: string;
    totalAmount?: number;
    version?: number;
    isActive?: boolean;
    items: Array<{
      feeCategoryId?: string;
      categoryId?: string;
      label?: string;
      name?: string;
      amount: number;
      isMandatory?: boolean;
      sortOrder?: number;
    }>;
  }): Promise<FeeStructure> => {
    const code = data.code || `FS-${Date.now().toString().slice(-6)}`;
    const payload = {
      code,
      name: data.name,
      description: data.description || undefined,
      courseId: data.courseId || undefined,
      academicSessionId: data.academicSessionId || undefined,
      branchId: data.branchId || undefined,
      currency: data.currency || 'INR',
      items: (data.items || []).map((it, idx) => ({
        feeCategoryId: it.feeCategoryId || it.categoryId || '',
        label: it.label || it.name || `Fee Item ${idx + 1}`,
        amount: Number(it.amount),
        isMandatory: it.isMandatory ?? true,
        sortOrder: it.sortOrder ?? idx + 1,
      })),
    };
    return unwrap(apiClient.post('/fee-structures', payload));
  },

  updateStructure: async (id: string, data: Partial<FeeStructure>): Promise<FeeStructure> => {
    return unwrap(apiClient.patch(`/fee-structures/${id}`, data));
  },

  cloneStructure: async (
    id: string,
    data: { targetSessionId?: string; newSessionId?: string; name?: string; newName?: string; code?: string; newCode?: string }
  ): Promise<FeeStructure> => {
    const payload = {
      targetSessionId: data.targetSessionId || data.newSessionId,
      name: data.newName || data.name,
      code: data.newCode || data.code,
    };
    return unwrap(apiClient.post(`/fee-structures/${id}/clone`, payload));
  },

  deleteStructure: async (id: string): Promise<void> => {
    await apiClient.delete(`/fee-structures/${id}`);
  },

  /* ─── Allocations ────────────────────────────────────────── */
  getAllocations: async (params?: FeeAllocationFilterParams): Promise<PaginatedResult<StudentFeeAllocation>> => {
    return unwrapPaginated(apiClient.get('/fees/allocations', { params }));
  },

  getAllocationById: async (id: string): Promise<StudentFeeAllocation> => {
    return unwrap(apiClient.get(`/fees/allocations/${id}`));
  },

  createAllocation: async (data: {
    studentId: string;
    admissionId?: string;
    feeStructureId: string;
    branchId?: string;
    academicSessionId?: string;
    scholarshipId?: string;
    planType?: 'single' | 'semester' | 'quarterly' | 'monthly' | 'custom' | string;
    customInstallments?: Array<{ installmentNo: number; dueDate: string; amount: number }>;
    startDate?: string;
    notes?: string;
  }): Promise<StudentFeeAllocation> => {
    const payload = {
      studentId: data.studentId,
      admissionId: data.admissionId || undefined,
      feeStructureId: data.feeStructureId,
      branchId: data.branchId || undefined,
      academicSessionId: data.academicSessionId || undefined,
      scholarshipId: data.scholarshipId || undefined,
      planType: (data.planType?.toLowerCase() || 'single') as any,
      customInstallments: data.customInstallments || undefined,
      startDate: data.startDate || undefined,
      notes: data.notes || undefined,
    };
    return unwrap(apiClient.post('/fees/allocations', payload));
  },

  applyWaiver: async (
    allocationId: string,
    data: { amount?: number; waiverAmount?: number; reason?: string; waiverReason?: string }
  ): Promise<StudentFeeAllocation> => {
    const payload = {
      waiverAmount: Number(data.waiverAmount ?? data.amount ?? 0),
      waiverReason: data.waiverReason || data.reason || 'Scholarship waiver applied',
    };
    return unwrap(apiClient.post(`/fees/allocations/${allocationId}/waiver`, payload));
  },

  getStudentLedger: async (studentId: string): Promise<any> => {
    return unwrap(apiClient.get(`/fees/allocations/student/${studentId}/ledger`));
  },

  /* ─── Invoices ───────────────────────────────────────────── */
  getInvoices: async (params?: {
    search?: string;
    studentId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Invoice>> => {
    return unwrapPaginated(apiClient.get('/invoices', { params }));
  },

  getInvoiceById: async (id: string): Promise<Invoice> => {
    return unwrap(apiClient.get(`/invoices/${id}`));
  },

  createInvoice: async (data: { allocationId: string; dueDate: string; items: any[] }): Promise<Invoice> => {
    return unwrap(apiClient.post('/invoices', data));
  },

  cancelInvoice: async (id: string, reason: string): Promise<Invoice> => {
    return unwrap(apiClient.post(`/invoices/${id}/cancel`, { reason }));
  },

  /* ─── Payments & POS ─────────────────────────────────────── */
  getPayments: async (params?: PaymentFilterParams): Promise<PaginatedResult<Payment>> => {
    return unwrapPaginated(apiClient.get('/payments', { params }));
  },

  getPaymentById: async (id: string): Promise<Payment> => {
    return unwrap(apiClient.get(`/payments/${id}`));
  },

  collectPayment: async (data: {
    studentId: string;
    admissionId?: string;
    branchId: string;
    amount: number;
    method?: string;
    currency?: string;
    paymentDate?: string;
    transactionRef?: string;
    referenceNo?: string;
    bankName?: string;
    chequeDate?: string;
    invoiceId?: string;
    installmentIds?: string[];
    notes?: string;
    remarks?: string;
  }): Promise<Payment> => {
    const rawMethod = (data.method || 'cash').toLowerCase();
    const mappedMethod =
      rawMethod === 'upi'
        ? 'upi'
        : rawMethod === 'cash'
        ? 'cash'
        : rawMethod === 'card' || rawMethod === 'credit_card'
        ? 'card'
        : rawMethod === 'cheque'
        ? 'cheque'
        : rawMethod === 'net_banking' || rawMethod === 'bank_transfer'
        ? 'bank_transfer'
        : 'cash';

    const payload = {
      studentId: data.studentId,
      admissionId: data.admissionId || undefined,
      branchId: data.branchId,
      amount: Number(data.amount),
      method: mappedMethod as any,
      currency: data.currency || 'INR',
      paymentDate: data.paymentDate || new Date().toISOString().slice(0, 10),
      transactionRef: data.transactionRef || data.referenceNo || undefined,
      bankName: data.bankName || undefined,
      chequeDate: data.chequeDate || undefined,
      invoiceId: data.invoiceId || undefined,
      installmentIds: data.installmentIds || undefined,
      notes: data.notes || data.remarks || undefined,
    };
    return unwrap(apiClient.post('/payments', payload));
  },

  verifyPayment: async (
    id: string,
    data: { status: 'successful' | 'failed' | 'SUCCESS' | 'FAILED'; notes?: string; remarks?: string }
  ): Promise<Payment> => {
    const status = data.status.toLowerCase() as 'successful' | 'failed';
    const payload = {
      status,
      notes: data.notes || data.remarks || undefined,
    };
    return unwrap(apiClient.post(`/payments/${id}/verify`, payload));
  },

  /* ─── Receipts ───────────────────────────────────────────── */
  getReceipts: async (params?: ReceiptFilterParams): Promise<PaginatedResult<Receipt>> => {
    return unwrapPaginated(apiClient.get('/receipts', { params }));
  },

  getReceiptById: async (id: string): Promise<Receipt> => {
    return unwrap(apiClient.get(`/receipts/${id}`));
  },

  cancelReceipt: async (id: string, reason: string): Promise<Receipt> => {
    return unwrap(apiClient.post(`/receipts/${id}/cancel`, { reason }));
  },

  /* ─── Refunds ────────────────────────────────────────────── */
  getRefunds: async (params?: RefundFilterParams): Promise<PaginatedResult<Refund>> => {
    return unwrapPaginated(apiClient.get('/refunds', { params }));
  },

  getRefundById: async (id: string): Promise<Refund> => {
    return unwrap(apiClient.get(`/refunds/${id}`));
  },

  requestRefund: async (data: {
    paymentId: string;
    studentId?: string;
    amount: number;
    reason: string;
    notes?: string;
  }): Promise<Refund> => {
    const payload = {
      paymentId: data.paymentId,
      amount: Number(data.amount),
      reason: data.reason,
      notes: data.notes || undefined,
    };
    return unwrap(apiClient.post('/refunds', payload));
  },

  reviewRefund: async (
    id: string,
    decisionOrAction: 'approve' | 'reject' | 'APPROVED' | 'REJECTED',
    notes?: string,
    rejectionReason?: string
  ): Promise<Refund> => {
    const action = decisionOrAction.toLowerCase() as 'approve' | 'reject';
    const payload = {
      action,
      notes: notes || undefined,
      rejectionReason: action === 'reject' ? rejectionReason || notes || 'Rejected by finance authority' : undefined,
    };
    return unwrap(apiClient.post(`/refunds/${id}/review`, payload));
  },

  processRefund: async (
    id: string,
    data: { refundMethod?: string; method?: string; transactionRef?: string; paymentReference?: string; notes?: string }
  ): Promise<Refund> => {
    const payload = {
      refundMethod: data.refundMethod || data.method || 'bank_transfer',
      transactionRef: data.transactionRef || data.paymentReference || undefined,
      notes: data.notes || undefined,
    };
    return unwrap(apiClient.post(`/refunds/${id}/process`, payload));
  },

  /* ─── Scholarships ───────────────────────────────────────── */
  getScholarships: async (params?: { search?: string; branchId?: string; isActive?: boolean | string; page?: number; limit?: number }): Promise<any> => {
    return unwrapPaginated(apiClient.get('/scholarships', { params }));
  },

  createScholarship: async (data: {
    name: string;
    code?: string;
    description?: string;
    type?: 'percentage' | 'fixed_amount';
    value: number;
    minPercentage?: number;
    isActive?: boolean;
  }): Promise<any> => {
    return unwrap(apiClient.post('/scholarships', data));
  },
};
