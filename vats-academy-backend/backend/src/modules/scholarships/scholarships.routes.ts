// ============================================================
//  src/modules/scholarships/scholarships.routes.ts
//  Router for the Scholarships module.
// ============================================================

import { Router } from 'express';
import { scholarshipsController } from './scholarships.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createScholarshipSchema,
  updateScholarshipSchema,
  scholarshipFilterSchema,
  scholarshipIdParamSchema,
} from './scholarships.validation';

export const scholarshipsRouter = Router();

// Apply auth to all routes
scholarshipsRouter.use(requireAuth);

scholarshipsRouter.post(
  '/',
  requirePermission('scholarships', 'create'),
  validate({ body: createScholarshipSchema }),
  scholarshipsController.create,
);

scholarshipsRouter.get(
  '/',
  requirePermission('scholarships', 'view'),
  validate({ query: scholarshipFilterSchema }),
  scholarshipsController.getAll,
);

scholarshipsRouter.get(
  '/:id',
  requirePermission('scholarships', 'view'),
  validate({ params: scholarshipIdParamSchema }),
  scholarshipsController.getById,
);

scholarshipsRouter.patch(
  '/:id',
  requirePermission('scholarships', 'edit'),
  validate({ params: scholarshipIdParamSchema, body: updateScholarshipSchema }),
  scholarshipsController.update,
);

scholarshipsRouter.delete(
  '/:id',
  requirePermission('scholarships', 'delete'),
  validate({ params: scholarshipIdParamSchema }),
  scholarshipsController.delete,
);
