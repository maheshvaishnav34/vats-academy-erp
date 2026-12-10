// ============================================================
//  src/modules/academic-sessions/academic-sessions.routes.ts
//  Router configuration for the Academic Session module.
// ============================================================

import { Router } from 'express';
import { academicSessionsController } from './academic-sessions.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import {
  createAcademicSessionSchema,
  updateAcademicSessionSchema,
  sessionIdParamSchema,
  academicSessionFilterSchema,
} from './academic-sessions.validation';

export const academicSessionsRouter = Router();

academicSessionsRouter.use(authenticate, resolveBranch);

academicSessionsRouter
  .route('/')
  .get(
    requirePermission('academic-sessions:view'),
    validate({ query: academicSessionFilterSchema }),
    academicSessionsController.getAll,
  )
  .post(
    requirePermission('academic-sessions:create'),
    validate({ body: createAcademicSessionSchema }),
    academicSessionsController.create,
  );

academicSessionsRouter
  .route('/:id')
  .get(
    requirePermission('academic-sessions:view'),
    validate({ params: sessionIdParamSchema }),
    academicSessionsController.getById,
  )
  .patch(
    requirePermission('academic-sessions:edit'),
    validate({ params: sessionIdParamSchema, body: updateAcademicSessionSchema }),
    academicSessionsController.update,
  )
  .delete(
    requirePermission('academic-sessions:delete'),
    validate({ params: sessionIdParamSchema }),
    academicSessionsController.delete,
  );

academicSessionsRouter.post(
  '/:id/restore',
  requirePermission('academic-sessions:edit'),
  validate({ params: sessionIdParamSchema }),
  academicSessionsController.restore,
);
