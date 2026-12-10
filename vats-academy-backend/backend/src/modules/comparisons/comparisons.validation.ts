// src/modules/comparisons/comparisons.validation.ts
import { z } from 'zod';

export const createComparisonsSchema = z.object({ /* TODO */ });
export const updateComparisonsSchema = z.object({ /* TODO */ }).partial();
export const comparisonsIdSchema = z.object({ id: z.string().cuid() });
export const comparisonsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateComparisonsInput = z.infer<typeof createComparisonsSchema>;
export type UpdateComparisonsInput = z.infer<typeof updateComparisonsSchema>;
