// src/modules/blogs/blogs.validation.ts
import { z } from 'zod';

export const createBlogsSchema = z.object({ /* TODO */ });
export const updateBlogsSchema = z.object({ /* TODO */ }).partial();
export const blogsIdSchema = z.object({ id: z.string().cuid() });
export const blogsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateBlogsInput = z.infer<typeof createBlogsSchema>;
export type UpdateBlogsInput = z.infer<typeof updateBlogsSchema>;
