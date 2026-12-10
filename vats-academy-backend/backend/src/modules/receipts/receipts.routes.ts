// ============================================================
//  src/modules/receipts/receipts.routes.ts
//  Router for the Receipts module.
// ============================================================

import { Router } from 'express';
import { receiptsController } from './receipts.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  cancelReceiptSchema,
  receiptFilterSchema,
  receiptIdParamSchema,
} from './receipts.validation';

export const receiptsRouter = Router();

receiptsRouter.use(requireAuth);

receiptsRouter.get(
  '/',
  requirePermission('receipts', 'view'),
  validate({ query: receiptFilterSchema }),
  receiptsController.getAll,
);

receiptsRouter.get(
  '/:id',
  requirePermission('receipts', 'view'),
  validate({ params: receiptIdParamSchema }),
  receiptsController.getById,
);

receiptsRouter.post(
  '/:id/cancel',
  requirePermission('receipts', 'create'),
  validate({ params: receiptIdParamSchema, body: cancelReceiptSchema }),
  receiptsController.cancel,
);
