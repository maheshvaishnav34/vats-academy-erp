// ============================================================
//  src/modules/payments/payments.types.ts
//  Types and interfaces for the Payments module.
// ============================================================

export type PaymentMethod = 'cash' | 'bank_transfer' | 'upi' | 'card' | 'cheque' | 'online_gateway';
export type PaymentStatus = 'initiated' | 'pending_verification' | 'successful' | 'failed' | 'refunded' | 'partially_refunded';

export interface CreatePaymentDto {
  studentId: string;
  admissionId?: string;
  branchId: string;
  amount: number;
  method?: PaymentMethod;
  currency?: string;
  paymentDate?: string;
  transactionRef?: string;
  bankName?: string;
  chequeDate?: string;
  idempotencyKey?: string;
  invoiceId?: string;
  installmentIds?: string[];
  notes?: string;
}

export interface VerifyPaymentDto {
  status: 'successful' | 'failed';
  notes?: string;
}

export interface PaymentFilter {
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
