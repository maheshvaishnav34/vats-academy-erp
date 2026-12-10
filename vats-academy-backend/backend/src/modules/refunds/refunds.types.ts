// ============================================================
//  src/modules/refunds/refunds.types.ts
//  Types and interfaces for the Refunds module.
// ============================================================

export type RefundStatus = 'requested' | 'approved' | 'rejected' | 'processed' | 'refunded';

export interface CreateRefundDto {
  paymentId: string;
  amount: number;
  reason: string;
  notes?: string;
}

export interface ReviewRefundDto {
  action: 'approve' | 'reject';
  rejectionReason?: string;
  notes?: string;
}

export interface ProcessRefundDto {
  refundMethod: string;
  transactionRef?: string;
  notes?: string;
}

export interface RefundFilter {
  paymentId?: string;
  studentId?: string;
  branchId?: string;
  status?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}
