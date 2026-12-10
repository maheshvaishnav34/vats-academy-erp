// ============================================================
//  src/modules/intakes/intakes.routes.ts
//  Router configuration for the Intake module.
// ============================================================

import { Router } from 'express';
import { intakesController } from './intakes.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import {
  createIntakeSchema,
  updateIntakeSchema,
  updateIntakeStatusSchema,
  intakeIdParamSchema,
  intakeFilterSchema,
} from './intakes.validation';

export const intakesRouter = Router();

intakesRouter.use(authenticate, resolveBranch);

intakesRouter
  .route('/')
  .get(
    requirePermission('intakes:view'),
    validate({ query: intakeFilterSchema }),
    intakesController.getAll,
  )
  .post(
    requirePermission('intakes:create'),
    validate({ body: createIntakeSchema }),
    intakesController.create,
  );

intakesRouter
  .route('/:id')
  .get(
    requirePermission('intakes:view'),
    validate({ params: intakeIdParamSchema }),
    intakesController.getById,
  )
  .patch(
    requirePermission('intakes:edit'),
    validate({ params: intakeIdParamSchema, body: updateIntakeSchema }),
    intakesController.update,
  )
  .delete(
    requirePermission('intakes:delete'),
    validate({ params: intakeIdParamSchema }),
    intakesController.delete,
  );

intakesRouter.patch(
  '/:id/status',
  requirePermission('intakes:edit'),
  validate({ params: intakeIdParamSchema, body: updateIntakeStatusSchema }),
  intakesController.updateStatus,
);

intakesRouter.post(
  '/:id/restore',
  requirePermission('intakes:edit'),
  validate({ params: intakeIdParamSchema }),
  intakesController.restore,
);
