// ============================================================
//  src/modules/receipts/receipts.types.ts
//  Types and interfaces for the Receipts module.
// ============================================================

export interface CancelReceiptDto {
  reason: string;
}

export interface ReceiptFilter {
  studentId?: string;
  paymentId?: string;
  branchId?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}
