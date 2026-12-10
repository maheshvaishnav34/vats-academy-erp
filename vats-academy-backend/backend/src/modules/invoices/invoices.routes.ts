// ============================================================
//  src/modules/invoices/invoices.routes.ts
//  Router for the Invoices module.
// ============================================================

import { Router } from 'express';
import { invoicesController } from './invoices.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createInvoiceSchema,
  cancelInvoiceSchema,
  invoiceFilterSchema,
  invoiceIdParamSchema,
} from './invoices.validation';

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth);

invoicesRouter.post(
  '/',
  requirePermission('fee-structures', 'create'),
  validate({ body: createInvoiceSchema }),
  invoicesController.create,
);

invoicesRouter.get(
  '/',
  requirePermission('fee-structures', 'view'),
  validate({ query: invoiceFilterSchema }),
  invoicesController.getAll,
);

invoicesRouter.get(
  '/:id',
  requirePermission('fee-structures', 'view'),
  validate({ params: invoiceIdParamSchema }),
  invoicesController.getById,
);

invoicesRouter.post(
  '/:id/cancel',
  requirePermission('fee-structures', 'edit'),
  validate({ params: invoiceIdParamSchema, body: cancelInvoiceSchema }),
  invoicesController.cancel,
);
