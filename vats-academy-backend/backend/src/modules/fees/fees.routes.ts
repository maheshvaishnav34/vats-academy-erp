// ============================================================
//  src/modules/fees/fees.routes.ts
//  Router for Student Fee Allocations.
// ============================================================

import { Router } from 'express';
import { feesController } from './fees.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createAllocationSchema,
  applyWaiverSchema,
  feeAllocationFilterSchema,
  allocationIdParamSchema,
} from './fees.validation';

export const feesRouter = Router();

feesRouter.use(requireAuth);

feesRouter.post(
  '/allocations',
  requirePermission('fee-structures', 'create'),
  validate({ body: createAllocationSchema }),
  feesController.createAllocation,
);

feesRouter.get(
  '/allocations',
  requirePermission('fee-structures', 'view'),
  validate({ query: feeAllocationFilterSchema }),
  feesController.getAll,
);

feesRouter.get(
  '/allocations/:id',
  requirePermission('fee-structures', 'view'),
  validate({ params: allocationIdParamSchema }),
  feesController.getById,
);

feesRouter.post(
  '/allocations/:id/waiver',
  requirePermission('fee-structures', 'edit'),
  validate({ params: allocationIdParamSchema, body: applyWaiverSchema }),
  feesController.applyWaiver,
);

feesRouter.get(
  '/allocations/student/:studentId/ledger',
  requirePermission('fee-structures', 'view'),
  feesController.getStudentLedger,
);
