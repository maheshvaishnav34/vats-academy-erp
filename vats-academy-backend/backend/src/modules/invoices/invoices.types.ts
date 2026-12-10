// ============================================================
//  src/modules/invoices/invoices.types.ts
//  Types and interfaces for the Invoices module.
// ============================================================

export interface CreateInvoiceDto {
  studentId: string;
  allocationId: string;
  installmentIds?: string[];
  dueDate?: string;
  notes?: string;
}

export interface CancelInvoiceDto {
  reason: string;
}

export interface InvoiceFilter {
  studentId?: string;
  allocationId?: string;
  branchId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}
