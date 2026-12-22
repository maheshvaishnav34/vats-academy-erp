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

export const createStaffUserSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Valid email address is required').max(150),
  phone: z
    .string()
    .regex(/^\d{10}$/, 'Phone number must be exactly 10 digits')
    .optional()
    .nullable()
    .or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  roleId: z.string().min(1, 'Role is required'),
  branchId: z.string().min(1, 'Branch is required'),
  isActive: z.boolean().optional().default(true),
  notes: z.string().optional().nullable(),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateStaffUserInput = z.infer<typeof createStaffUserSchema>;
export type AssignUserRolesInput = z.infer<typeof assignUserRolesSchema>;
export type AssignUserBranchesInput = z.infer<typeof assignUserBranchesSchema>;
export type AssignUserPermissionsInput = z.infer<typeof assignUserPermissionsSchema>;
export type UsersFilterInput = z.infer<typeof usersFilterSchema>;
