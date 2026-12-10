// ============================================================
//  src/modules/colleges/colleges.routes.ts
//  Router configuration for the College module.
// ============================================================

import { Router } from 'express';
import { collegesController } from './colleges.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import {
  createCollegeSchema,
  updateCollegeSchema,
  collegeIdParamSchema,
  collegeFilterSchema,
} from './colleges.validation';

export const collegesRouter = Router();

collegesRouter.use(authenticate, resolveBranch);

collegesRouter
  .route('/')
  .get(
    requirePermission('colleges:view'),
    validate({ query: collegeFilterSchema }),
    collegesController.getAll,
  )
  .post(
    requirePermission('colleges:create'),
    validate({ body: createCollegeSchema }),
    collegesController.create,
  );

collegesRouter
  .route('/:id')
  .get(
    requirePermission('colleges:view'),
    validate({ params: collegeIdParamSchema }),
    collegesController.getById,
  )
  .patch(
    requirePermission('colleges:edit'),
    validate({ params: collegeIdParamSchema, body: updateCollegeSchema }),
    collegesController.update,
  )
  .delete(
    requirePermission('colleges:delete'),
    validate({ params: collegeIdParamSchema }),
    collegesController.delete,
  );

collegesRouter.post(
  '/:id/restore',
  requirePermission('colleges:edit'),
  validate({ params: collegeIdParamSchema }),
  collegesController.restore,
);

collegesRouter.get(
  '/:id/courses',
  requirePermission('colleges:view'),
  validate({ params: collegeIdParamSchema }),
  collegesController.getCourses,
);
