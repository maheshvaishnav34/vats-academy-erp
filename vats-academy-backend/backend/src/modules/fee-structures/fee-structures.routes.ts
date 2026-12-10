// ============================================================
//  src/modules/fee-structures/fee-structures.routes.ts
//  Router for Fee Categories and Fee Structures.
// ============================================================

import { Router } from 'express';
import { feeStructuresController } from './fee-structures.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createFeeCategorySchema,
  updateFeeCategorySchema,
  feeCategoryFilterSchema,
  createFeeStructureSchema,
  updateFeeStructureSchema,
  feeStructureFilterSchema,
  idParamSchema,
} from './fee-structures.validation';

export const feeStructuresRouter = Router();

// Apply auth to all routes
feeStructuresRouter.use(requireAuth);

// ─── Categories ───────────────────────────────────────────
feeStructuresRouter.post(
  '/categories',
  requirePermission('fee-structures', 'create'),
  validate({ body: createFeeCategorySchema }),
  feeStructuresController.createCategory,
);

feeStructuresRouter.get(
  '/categories',
  requirePermission('fee-structures', 'view'),
  validate({ query: feeCategoryFilterSchema }),
  feeStructuresController.getAllCategories,
);

feeStructuresRouter.get(
  '/categories/:id',
  requirePermission('fee-structures', 'view'),
  validate({ params: idParamSchema }),
  feeStructuresController.getCategoryById,
);

feeStructuresRouter.patch(
  '/categories/:id',
  requirePermission('fee-structures', 'edit'),
  validate({ params: idParamSchema, body: updateFeeCategorySchema }),
  feeStructuresController.updateCategory,
);

// ─── Fee Structures ───────────────────────────────────────
feeStructuresRouter.post(
  '/',
  requirePermission('fee-structures', 'create'),
  validate({ body: createFeeStructureSchema }),
  feeStructuresController.create,
);

feeStructuresRouter.get(
  '/',
  requirePermission('fee-structures', 'view'),
  validate({ query: feeStructureFilterSchema }),
  feeStructuresController.getAll,
);

feeStructuresRouter.get(
  '/:id',
  requirePermission('fee-structures', 'view'),
  validate({ params: idParamSchema }),
  feeStructuresController.getById,
);

feeStructuresRouter.patch(
  '/:id',
  requirePermission('fee-structures', 'edit'),
  validate({ params: idParamSchema, body: updateFeeStructureSchema }),
  feeStructuresController.update,
);

feeStructuresRouter.delete(
  '/:id',
  requirePermission('fee-structures', 'delete'),
  validate({ params: idParamSchema }),
  feeStructuresController.delete,
);

feeStructuresRouter.post(
  '/:id/clone',
  requirePermission('fee-structures', 'create'),
  feeStructuresController.clone,
);
