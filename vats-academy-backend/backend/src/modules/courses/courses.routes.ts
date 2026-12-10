// ============================================================
//  src/modules/courses/courses.routes.ts
//  Router configuration for the Course module.
// ============================================================

import { Router } from 'express';
import { coursesController } from './courses.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import {
  createCourseSchema,
  updateCourseSchema,
  courseIdParamSchema,
  courseFilterSchema,
  mapUniversityCourseSchema,
  mapCollegeCourseSchema,
  offeringIdParamSchema,
} from './courses.validation';

export const coursesRouter = Router();

coursesRouter.use(authenticate, resolveBranch);

coursesRouter
  .route('/')
  .get(
    requirePermission('courses:view'),
    validate({ query: courseFilterSchema }),
    coursesController.getAll,
  )
  .post(
    requirePermission('courses:create'),
    validate({ body: createCourseSchema }),
    coursesController.create,
  );

coursesRouter
  .route('/:id')
  .get(
    requirePermission('courses:view'),
    validate({ params: courseIdParamSchema }),
    coursesController.getById,
  )
  .patch(
    requirePermission('courses:edit'),
    validate({ params: courseIdParamSchema, body: updateCourseSchema }),
    coursesController.update,
  )
  .delete(
    requirePermission('courses:delete'),
    validate({ params: courseIdParamSchema }),
    coursesController.delete,
  );

coursesRouter.post(
  '/:id/restore',
  requirePermission('courses:edit'),
  validate({ params: courseIdParamSchema }),
  coursesController.restore,
);

coursesRouter.post(
  '/:id/map-university',
  requirePermission('courses:edit'),
  validate({ params: courseIdParamSchema, body: mapUniversityCourseSchema }),
  coursesController.mapToUniversity,
);

coursesRouter.post(
  '/:id/map-college',
  requirePermission('courses:edit'),
  validate({ params: courseIdParamSchema, body: mapCollegeCourseSchema }),
  coursesController.mapToCollege,
);

coursesRouter.delete(
  '/offerings/:offeringId',
  requirePermission('courses:edit'),
  validate({ params: offeringIdParamSchema }),
  coursesController.removeOffering,
);
