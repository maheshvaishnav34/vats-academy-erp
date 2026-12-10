// ============================================================
//  src/modules/roles/roles.routes.ts
//  Express Router for Role Management endpoints.
// ============================================================

import { Router } from 'express';
import { rolesController } from './roles.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createRoleSchema,
  updateRoleSchema,
  assignPermissionsSchema,
  roleIdSchema,
  rolesFilterSchema,
} from './roles.validation';

export const rolesRouter = Router();

// All role endpoints require authenticated user
rolesRouter.use(requireAuth);

rolesRouter
  .route('/')
  .get(
    requirePermission('roles', 'view'),
    validate({ query: rolesFilterSchema }),
    rolesController.getAll,
  )
  .post(
    requirePermission('roles', 'create'),
    validate({ body: createRoleSchema }),
    rolesController.create,
  );

rolesRouter
  .route('/:id')
  .get(
    requirePermission('roles', 'view'),
    validate({ params: roleIdSchema }),
    rolesController.getById,
  )
  .patch(
    requirePermission('roles', 'edit'),
    validate({ params: roleIdSchema, body: updateRoleSchema }),
    rolesController.update,
  )
  .delete(
    requirePermission('roles', 'delete'),
    validate({ params: roleIdSchema }),
    rolesController.delete,
  );

// Role permissions management
rolesRouter
  .route('/:id/permissions')
  .get(
    requirePermission('roles', 'view'),
    validate({ params: roleIdSchema }),
    rolesController.getPermissions,
  )
  .put(
    requirePermission('roles', 'assign'),
    validate({ params: roleIdSchema, body: assignPermissionsSchema }),
    rolesController.assignPermissions,
  );

// Role users listing
rolesRouter
  .route('/:id/users')
  .get(
    requirePermission('roles', 'view'),
    validate({ params: roleIdSchema }),
    rolesController.getUsers,
  );
