// ============================================================
//  src/modules/fee-structures/fee-structures.types.ts
//  Types and interfaces for Fee Categories and Fee Structures.
// ============================================================

export interface CreateFeeCategoryDto {
  name: string;
  code: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateFeeCategoryDto {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface FeeCategoryFilter {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateFeeStructureItemDto {
  feeCategoryId: string;
  label: string;
  amount: number;
  isMandatory?: boolean;
  sortOrder?: number;
}

export interface CreateFeeStructureDto {
  code: string;
  name: string;
  description?: string;
  courseId?: string;
  academicSessionId?: string;
  branchId?: string;
  currency?: string;
  items: CreateFeeStructureItemDto[];
}

export interface UpdateFeeStructureDto {
  name?: string;
  description?: string;
  courseId?: string;
  academicSessionId?: string;
  branchId?: string;
  currency?: string;
  isActive?: boolean;
  items?: CreateFeeStructureItemDto[];
}

export interface FeeStructureFilter {
  search?: string;
  courseId?: string;
  academicSessionId?: string;
  branchId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}
