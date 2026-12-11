// ============================================================
//  src/modules/users/users.routes.ts
//  Express Router for User Roles and RBAC Management endpoints.
// ============================================================

import { Router } from 'express';
import { usersController } from './users.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  userIdSchema,
  createStaffUserSchema,
  updateUserStatusSchema,
  usersFilterSchema,
  assignUserRolesSchema,
  assignUserBranchesSchema,
  assignUserPermissionsSchema,
} from './users.validation';

export const usersRouter = Router();

usersRouter.use(requireAuth);

// List & Create Staff / Counsellors
usersRouter
  .route('/')
  .get(
    requirePermission('users', 'view'),
    validate({ query: usersFilterSchema }),
    usersController.listUsers,
  )
  .post(
    requirePermission('users', 'create'),
    validate({ body: createStaffUserSchema }),
    usersController.createUser,
  );

usersRouter
  .route('/:id/status')
  .patch(
    requirePermission('users', 'edit'),
    validate({ params: userIdSchema, body: updateUserStatusSchema }),
    usersController.updateUserStatus,
  );

// User Roles
usersRouter
  .route('/:id/roles')
  .get(
    requirePermission('users', 'view'),
    validate({ params: userIdSchema }),
    usersController.getUserRoles,
  )
  .put(
    requirePermission('users', 'assign'),
    validate({ params: userIdSchema, body: assignUserRolesSchema }),
    usersController.assignUserRoles,
  );

// User Permissions (effective list & overrides)
usersRouter
  .route('/:id/permissions')
  .get(
    requirePermission('users', 'view'),
    validate({ params: userIdSchema }),
    usersController.getUserPermissions,
  )
  .put(
    requirePermission('permissions', 'assign'),
    validate({ params: userIdSchema, body: assignUserPermissionsSchema }),
    usersController.assignUserPermissions,
  );

// User Branches
usersRouter
  .route('/:id/branches')
  .get(
    requirePermission('branches', 'view'),
    validate({ params: userIdSchema }),
    usersController.getUserBranches,
  )
  .put(
    requirePermission('branches', 'assign'),
    validate({ params: userIdSchema, body: assignUserBranchesSchema }),
    usersController.assignUserBranches,
  );
