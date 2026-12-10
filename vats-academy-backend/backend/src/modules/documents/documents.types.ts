// src/modules/documents/documents.types.ts
export interface DocumentsBaseDto { /* TODO: define fields */ }
export interface CreateDocumentsDto extends DocumentsBaseDto { /* TODO */ }
export interface UpdateDocumentsDto extends Partial<DocumentsBaseDto> { /* TODO */ }
export interface DocumentsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface DocumentsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
