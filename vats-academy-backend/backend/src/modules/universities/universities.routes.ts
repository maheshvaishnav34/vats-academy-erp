// ============================================================
//  src/modules/universities/universities.routes.ts
//  Router configuration for the University module.
// ============================================================

import { Router } from 'express';
import { universitiesController } from './universities.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import {
  createUniversitySchema,
  updateUniversitySchema,
  universityIdParamSchema,
  universityFilterSchema,
} from './universities.validation';

export const universitiesRouter = Router();

universitiesRouter.use(authenticate, resolveBranch);

universitiesRouter
  .route('/')
  .get(
    requirePermission('universities:view'),
    validate({ query: universityFilterSchema }),
    universitiesController.getAll,
  )
  .post(
    requirePermission('universities:create'),
    validate({ body: createUniversitySchema }),
    universitiesController.create,
  );

universitiesRouter
  .route('/:id')
  .get(
    requirePermission('universities:view'),
    validate({ params: universityIdParamSchema }),
    universitiesController.getById,
  )
  .patch(
    requirePermission('universities:edit'),
    validate({ params: universityIdParamSchema, body: updateUniversitySchema }),
    universitiesController.update,
  )
  .delete(
    requirePermission('universities:delete'),
    validate({ params: universityIdParamSchema }),
    universitiesController.delete,
  );

universitiesRouter.post(
  '/:id/restore',
  requirePermission('universities:edit'),
  validate({ params: universityIdParamSchema }),
  universitiesController.restore,
);

universitiesRouter.get(
  '/:id/colleges',
  requirePermission('universities:view'),
  validate({ params: universityIdParamSchema }),
  universitiesController.getColleges,
);

universitiesRouter.get(
  '/:id/courses',
  requirePermission('universities:view'),
  validate({ params: universityIdParamSchema }),
  universitiesController.getCourses,
);
