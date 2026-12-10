// src/modules/blogs/blogs.types.ts
export interface BlogsBaseDto { /* TODO: define fields */ }
export interface CreateBlogsDto extends BlogsBaseDto { /* TODO */ }
export interface UpdateBlogsDto extends Partial<BlogsBaseDto> { /* TODO */ }
export interface BlogsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface BlogsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
