// src/modules/cms/cms.types.ts
export interface CmsBaseDto { /* TODO: define fields */ }
export interface CreateCmsDto extends CmsBaseDto { /* TODO */ }
export interface UpdateCmsDto extends Partial<CmsBaseDto> { /* TODO */ }
export interface CmsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface CmsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
