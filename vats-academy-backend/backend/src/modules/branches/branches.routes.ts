// ============================================================
//  src/modules/branches/branches.routes.ts
//  Express Router for Branch Management endpoints.
// ============================================================

import { Router } from 'express';
import { branchesController } from './branches.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { requireBranchAccess } from '../../middlewares/branch.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createBranchSchema,
  updateBranchSchema,
  branchStatusSchema,
  branchIdSchema,
  branchUserParamSchema,
  userIdParamSchema,
  assignBranchUserSchema,
  branchFilterSchema,
  branchUserFilterSchema,
} from './branches.validation';

export const branchesRouter = Router();

// All branch routes require valid authentication
branchesRouter.use(requireAuth);

/* ─── 1. Branch Collection Routes ───────────────────────── */
branchesRouter
  .route('/')
  .get(
    requirePermission('branches', 'view'),
    validate({ query: branchFilterSchema }),
    branchesController.getAll,
  )
  .post(
    requirePermission('branches', 'create'),
    validate({ body: createBranchSchema }),
    branchesController.create,
  );

/* ─── 2. User-to-Branch Association Routes ──────────────── */
// Must be defined before `/:id` to avoid route clash
branchesRouter
  .route('/users/:userId')
  .get(
    requirePermission('branches', 'view'),
    validate({ params: userIdParamSchema }),
    branchesController.getUserBranches,
  );

/* ─── 3. Branch Status Route ────────────────────────────── */
branchesRouter
  .route('/:id/status')
  .patch(
    requirePermission('branches', 'edit'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchIdSchema, body: branchStatusSchema }),
    branchesController.updateStatus,
  );

/* ─── 4. Branch User Assignment Routes ──────────────────── */
branchesRouter
  .route('/:id/users')
  .get(
    requirePermission('branches', 'view'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchIdSchema, query: branchUserFilterSchema }),
    branchesController.getBranchUsers,
  )
  .post(
    requirePermission('branches', 'assign'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchIdSchema, body: assignBranchUserSchema }),
    branchesController.assignUser,
  );

branchesRouter
  .route('/:id/users/:userId/primary')
  .patch(
    requirePermission('branches', 'assign'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchUserParamSchema }),
    branchesController.setDefaultBranch,
  );

branchesRouter
  .route('/:id/users/:userId')
  .delete(
    requirePermission('branches', 'assign'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchUserParamSchema }),
    branchesController.removeUser,
  );

/* ─── 5. Branch Resource by ID Routes ───────────────────── */
branchesRouter
  .route('/:id')
  .get(
    requirePermission('branches', 'view'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchIdSchema }),
    branchesController.getById,
  )
  .patch(
    requirePermission('branches', 'edit'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchIdSchema, body: updateBranchSchema }),
    branchesController.update,
  )
  .delete(
    requirePermission('branches', 'delete'),
    requireBranchAccess('param', 'id'),
    validate({ params: branchIdSchema }),
    branchesController.delete,
  );
