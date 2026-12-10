// src/modules/comparisons/comparisons.types.ts
export interface ComparisonsBaseDto { /* TODO: define fields */ }
export interface CreateComparisonsDto extends ComparisonsBaseDto { /* TODO */ }
export interface UpdateComparisonsDto extends Partial<ComparisonsBaseDto> { /* TODO */ }
export interface ComparisonsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface ComparisonsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
