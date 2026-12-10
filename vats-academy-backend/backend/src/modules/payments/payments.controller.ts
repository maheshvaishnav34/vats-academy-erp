// ============================================================
//  src/modules/payments/payments.controller.ts
//  HTTP controller for the Payments module.
// ============================================================

import { Request, Response } from 'express';
import { paymentsService } from './payments.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';

export class PaymentsController {
  collect = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const payment = await paymentsService.collectPayment(
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Payment recorded successfully', payment));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const payment = await paymentsService.getById(req.params['id']!, authorizedBranches);
    return res.json(ApiResponse.ok('Payment details fetched successfully', payment));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await paymentsService.getAll(req.query as any, authorizedBranches);
    return res.json(ApiResponse.ok('Payments fetched successfully', result.payments, result.meta));
  });

  verify = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const payment = await paymentsService.verifyPayment(
      req.params['id']!,
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Payment status verified successfully', payment));
  });
}

export const paymentsController = new PaymentsController();
