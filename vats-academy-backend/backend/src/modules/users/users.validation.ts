// ============================================================
//  src/modules/users/users.validation.ts
//  Zod validation schemas for User RBAC assignments.
// ============================================================

import { z } from 'zod';

export const userIdSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
});

export const assignUserRolesSchema = z.object({
  primaryRoleId: z.string().optional(),
  roles: z
    .array(
      z.object({
        roleId: z.string({ required_error: 'roleId is required' }),
        branchId: z.string().optional().nullable(),
      }),
    )
    .optional(),
});

export const assignUserBranchesSchema = z.object({
  branchIds: z.array(z.string()),
  primaryBranchId: z.string().optional(),
});

export const assignUserPermissionsSchema = z.object({
  permissions: z.array(
    z.object({
      permissionId: z.string({ required_error: 'permissionId is required' }),
      isGranted: z.boolean().default(true),
    }),
  ),
});

export const usersFilterSchema = z.object({
  search: z.string().optional(),
  roleId: z.string().optional(),
  branchId: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export type AssignUserRolesInput = z.infer<typeof assignUserRolesSchema>;
export type AssignUserBranchesInput = z.infer<typeof assignUserBranchesSchema>;
export type AssignUserPermissionsInput = z.infer<typeof assignUserPermissionsSchema>;
export type UsersFilterInput = z.infer<typeof usersFilterSchema>;
