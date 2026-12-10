// ============================================================
//  src/modules/roles/roles.validation.ts
//  Zod validation schemas for the Roles module.
// ============================================================

import { z } from 'zod';

export const createRoleSchema = z.object({
  name: z
    .string({ required_error: 'Role name is required' })
    .trim()
    .min(2, 'Role name must be at least 2 characters')
    .max(100, 'Role name cannot exceed 100 characters'),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9_-]+$/, 'Slug must only contain lowercase letters, numbers, hyphens and underscores')
    .optional(),
  description: z.string().trim().max(500).optional(),
  permissionIds: z.array(z.string()).optional(),
});

export const updateRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Role name must be at least 2 characters')
    .max(100, 'Role name cannot exceed 100 characters')
    .optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

export const assignPermissionsSchema = z.object({
  permissionIds: z.array(z.string({ required_error: 'Permission ID must be a string' })),
});

export const roleIdSchema = z.object({
  id: z.string().min(1, 'Role ID is required'),
});

export const rolesFilterSchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type AssignPermissionsInput = z.infer<typeof assignPermissionsSchema>;
export type RolesFilterInput = z.infer<typeof rolesFilterSchema>;
