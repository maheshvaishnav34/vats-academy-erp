// ============================================================
//  src/modules/permissions/permissions.routes.ts
//  Express Router for Permission Management endpoints.
// ============================================================

import { Router } from 'express';
import { permissionsController } from './permissions.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createPermissionSchema,
  updatePermissionSchema,
  permissionIdSchema,
  permissionsFilterSchema,
} from './permissions.validation';

export const permissionsRouter = Router();

permissionsRouter.use(requireAuth);

permissionsRouter.get(
  '/modules',
  requirePermission('permissions', 'view'),
  permissionsController.getModules,
);

permissionsRouter
  .route('/')
  .get(
    requirePermission('permissions', 'view'),
    validate({ query: permissionsFilterSchema }),
    permissionsController.getAll,
  )
  .post(
    requirePermission('permissions', 'create'),
    validate({ body: createPermissionSchema }),
    permissionsController.create,
  );

permissionsRouter
  .route('/:id')
  .get(
    requirePermission('permissions', 'view'),
    validate({ params: permissionIdSchema }),
    permissionsController.getById,
  )
  .patch(
    requirePermission('permissions', 'edit'),
    validate({ params: permissionIdSchema, body: updatePermissionSchema }),
    permissionsController.update,
  )
  .delete(
    requirePermission('permissions', 'delete'),
    validate({ params: permissionIdSchema }),
    permissionsController.delete,
  );
