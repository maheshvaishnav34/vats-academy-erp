// ============================================================
//  src/modules/fees/fees.types.ts
//  Types and interfaces for Student Fee Allocations & Installments.
// ============================================================

export type InstallmentPlanType = 'single' | 'semester' | 'quarterly' | 'monthly' | 'custom';

export interface CustomInstallmentInput {
  installmentNo: number;
  dueDate: string;
  amount: number;
}

export interface CreateAllocationDto {
  studentId: string;
  admissionId?: string;
  feeStructureId: string;
  scholarshipId?: string;
  branchId: string;
  academicSessionId?: string;
  planType?: InstallmentPlanType;
  customInstallments?: CustomInstallmentInput[];
  startDate?: string;
  notes?: string;
}

export interface ApplyWaiverDto {
  waiverAmount: number;
  waiverReason: string;
}

export interface FeeAllocationFilter {
  studentId?: string;
  branchId?: string;
  status?: string;
  feeStructureId?: string;
  search?: string;
  page?: number;
  limit?: number;
}
