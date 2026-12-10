// src/modules/documents/documents.validation.ts
import { z } from 'zod';

export const createDocumentsSchema = z.object({ /* TODO */ });
export const updateDocumentsSchema = z.object({ /* TODO */ }).partial();
export const documentsIdSchema = z.object({ id: z.string().cuid() });
export const documentsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateDocumentsInput = z.infer<typeof createDocumentsSchema>;
export type UpdateDocumentsInput = z.infer<typeof updateDocumentsSchema>;
