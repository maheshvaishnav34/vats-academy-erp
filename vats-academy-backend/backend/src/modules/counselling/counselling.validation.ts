// src/modules/counselling/counselling.validation.ts
import { z } from 'zod';

export const createCounsellingSchema = z.object({ /* TODO */ });
export const updateCounsellingSchema = z.object({ /* TODO */ }).partial();
export const counsellingIdSchema = z.object({ id: z.string().cuid() });
export const counsellingFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateCounsellingInput = z.infer<typeof createCounsellingSchema>;
export type UpdateCounsellingInput = z.infer<typeof updateCounsellingSchema>;
