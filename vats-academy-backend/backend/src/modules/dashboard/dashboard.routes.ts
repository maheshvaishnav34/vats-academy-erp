// ============================================================
//  src/modules/dashboard/dashboard.routes.ts
//  Router for Multi-Role Dashboards.
// ============================================================

import { Router } from 'express';
import { dashboardController } from './dashboard.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { dashboardFilterSchema } from './dashboard.validation';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  '/admin',
  requirePermission('dashboard', 'view'),
  dashboardController.getAdmin,
);

dashboardRouter.get(
  '/branch',
  requirePermission('dashboard', 'view'),
  validate({ query: dashboardFilterSchema }),
  dashboardController.getBranch,
);

dashboardRouter.get(
  '/counsellor',
  requirePermission('dashboard', 'view'),
  dashboardController.getCounsellor,
);

dashboardRouter.get(
  '/accountant',
  requirePermission('dashboard', 'view'),
  dashboardController.getAccountant,
);

dashboardRouter.get(
  '/student',
  dashboardController.getStudent,
);
