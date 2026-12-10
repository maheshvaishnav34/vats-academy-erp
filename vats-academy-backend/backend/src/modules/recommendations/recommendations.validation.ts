// src/modules/recommendations/recommendations.validation.ts
import { z } from 'zod';

export const createRecommendationsSchema = z.object({ /* TODO */ });
export const updateRecommendationsSchema = z.object({ /* TODO */ }).partial();
export const recommendationsIdSchema = z.object({ id: z.string().cuid() });
export const recommendationsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateRecommendationsInput = z.infer<typeof createRecommendationsSchema>;
export type UpdateRecommendationsInput = z.infer<typeof updateRecommendationsSchema>;
