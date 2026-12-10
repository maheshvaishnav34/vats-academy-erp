// ============================================================
//  src/modules/permissions/permissions.validation.ts
//  Zod validation schemas for the Permissions module.
// ============================================================

import { z } from 'zod';

const VALID_ACTIONS = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'reject',
  'export',
  'assign',
  'refund',
] as const;

export const createPermissionSchema = z.object({
  name: z
    .string({ required_error: 'Permission name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(150),
  module: z
    .string({ required_error: 'Module name is required' })
    .trim()
    .min(2, 'Module must be at least 2 characters')
    .max(100)
    .toLowerCase(),
  action: z
    .enum(VALID_ACTIONS, {
      errorMap: () => ({
        message: `Action must be one of: ${VALID_ACTIONS.join(', ')}`,
      }),
    })
    .default('view'),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(150)
    .regex(/^[a-z0-9_-]+:[a-z0-9_-]+$/, 'Slug must be in the format "module:action"')
    .optional(),
  description: z.string().trim().max(500).optional(),
});

export const updatePermissionSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(500).optional(),
});

export const permissionIdSchema = z.object({
  id: z.string().min(1, 'Permission ID is required'),
});

export const permissionsFilterSchema = z.object({
  module: z.string().optional(),
  action: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export type CreatePermissionInput = z.infer<typeof createPermissionSchema>;
export type UpdatePermissionInput = z.infer<typeof updatePermissionSchema>;
export type PermissionsFilterInput = z.infer<typeof permissionsFilterSchema>;
