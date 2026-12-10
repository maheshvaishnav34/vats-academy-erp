// src/modules/counselling/counselling.types.ts
export interface CounsellingBaseDto { /* TODO: define fields */ }
export interface CreateCounsellingDto extends CounsellingBaseDto { /* TODO */ }
export interface UpdateCounsellingDto extends Partial<CounsellingBaseDto> { /* TODO */ }
export interface CounsellingFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface CounsellingEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
