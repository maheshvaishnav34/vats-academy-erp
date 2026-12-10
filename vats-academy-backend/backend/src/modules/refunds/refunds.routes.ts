// ============================================================
//  src/modules/refunds/refunds.routes.ts
//  Router for the Refunds module.
// ============================================================

import { Router } from 'express';
import { refundsController } from './refunds.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createRefundSchema,
  reviewRefundSchema,
  processRefundSchema,
  refundFilterSchema,
  refundIdParamSchema,
} from './refunds.validation';

export const refundsRouter = Router();

refundsRouter.use(requireAuth);

refundsRouter.post(
  '/',
  requirePermission('refunds', 'create'),
  validate({ body: createRefundSchema }),
  refundsController.request,
);

refundsRouter.get(
  '/',
  requirePermission('refunds', 'view'),
  validate({ query: refundFilterSchema }),
  refundsController.getAll,
);

refundsRouter.get(
  '/:id',
  requirePermission('refunds', 'view'),
  validate({ params: refundIdParamSchema }),
  refundsController.getById,
);

refundsRouter.post(
  '/:id/review',
  requirePermission('refunds', 'approve'),
  validate({ params: refundIdParamSchema, body: reviewRefundSchema }),
  refundsController.review,
);

refundsRouter.post(
  '/:id/process',
  requirePermission('refunds', 'refund'),
  validate({ params: refundIdParamSchema, body: processRefundSchema }),
  refundsController.process,
);
