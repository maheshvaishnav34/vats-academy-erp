// src/modules/faqs/faqs.validation.ts
import { z } from 'zod';

export const createFaqsSchema = z.object({ /* TODO */ });
export const updateFaqsSchema = z.object({ /* TODO */ }).partial();
export const faqsIdSchema = z.object({ id: z.string().cuid() });
export const faqsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateFaqsInput = z.infer<typeof createFaqsSchema>;
export type UpdateFaqsInput = z.infer<typeof updateFaqsSchema>;
