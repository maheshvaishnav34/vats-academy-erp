// ============================================================
//  src/modules/invoices/invoices.controller.ts
//  HTTP controller for the Invoices module.
// ============================================================

import { Request, Response } from 'express';
import { invoicesService } from './invoices.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';

export class InvoicesController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const invoice = await invoicesService.create(
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Invoice created successfully', invoice));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const invoice = await invoicesService.getById(req.params['id']!, authorizedBranches);
    return res.json(ApiResponse.ok('Invoice details fetched successfully', invoice));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await invoicesService.getAll(req.query as any, authorizedBranches);
    return res.json(ApiResponse.ok('Invoices fetched successfully', result.invoices, result.meta));
  });

  cancel = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const invoice = await invoicesService.cancel(
      req.params['id']!,
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Invoice cancelled successfully', invoice));
  });
}

export const invoicesController = new InvoicesController();
