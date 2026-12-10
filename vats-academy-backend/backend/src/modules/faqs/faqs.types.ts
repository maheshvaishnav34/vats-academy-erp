// src/modules/faqs/faqs.types.ts
export interface FaqsBaseDto { /* TODO: define fields */ }
export interface CreateFaqsDto extends FaqsBaseDto { /* TODO */ }
export interface UpdateFaqsDto extends Partial<FaqsBaseDto> { /* TODO */ }
export interface FaqsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface FaqsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
