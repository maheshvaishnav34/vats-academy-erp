// ============================================================
//  src/modules/payments/payments.routes.ts
//  Router for the Payments module.
// ============================================================

import { Router } from 'express';
import { paymentsController } from './payments.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createPaymentSchema,
  verifyPaymentSchema,
  paymentFilterSchema,
  paymentIdParamSchema,
} from './payments.validation';

export const paymentsRouter = Router();

paymentsRouter.use(requireAuth);

paymentsRouter.post(
  '/',
  requirePermission('payments', 'create'),
  validate({ body: createPaymentSchema }),
  paymentsController.collect,
);

paymentsRouter.get(
  '/',
  requirePermission('payments', 'view'),
  validate({ query: paymentFilterSchema }),
  paymentsController.getAll,
);

paymentsRouter.get(
  '/:id',
  requirePermission('payments', 'view'),
  validate({ params: paymentIdParamSchema }),
  paymentsController.getById,
);

paymentsRouter.post(
  '/:id/verify',
  requirePermission('payments', 'edit'),
  validate({ params: paymentIdParamSchema, body: verifyPaymentSchema }),
  paymentsController.verify,
);
