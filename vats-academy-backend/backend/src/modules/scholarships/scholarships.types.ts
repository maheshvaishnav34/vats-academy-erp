// ============================================================
//  src/modules/scholarships/scholarships.types.ts
//  Types and interfaces for the Scholarships module.
// ============================================================

export type ScholarshipType = 'percentage' | 'fixed_amount';

export interface CreateScholarshipDto {
  code: string;
  name: string;
  type?: ScholarshipType;
  discountPct?: number;
  discountAmt?: number;
  maxDiscount?: number;
  criteria?: string;
  isActive?: boolean;
}

export interface UpdateScholarshipDto {
  name?: string;
  type?: ScholarshipType;
  discountPct?: number;
  discountAmt?: number;
  maxDiscount?: number;
  criteria?: string;
  isActive?: boolean;
}

export interface ScholarshipFilter {
  search?: string;
  type?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}
