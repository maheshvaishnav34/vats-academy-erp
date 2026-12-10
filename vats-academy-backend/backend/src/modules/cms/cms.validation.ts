// src/modules/cms/cms.validation.ts
import { z } from 'zod';

export const createCmsSchema = z.object({ /* TODO */ });
export const updateCmsSchema = z.object({ /* TODO */ }).partial();
export const cmsIdSchema = z.object({ id: z.string().cuid() });
export const cmsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateCmsInput = z.infer<typeof createCmsSchema>;
export type UpdateCmsInput = z.infer<typeof updateCmsSchema>;
