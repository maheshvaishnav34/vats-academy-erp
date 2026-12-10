// ============================================================
//  src/modules/refunds/refunds.controller.ts
//  HTTP controller for the Refunds module.
// ============================================================

import { Request, Response } from 'express';
import { refundsService } from './refunds.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';

export class RefundsController {
  request = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const refund = await refundsService.requestRefund(
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Refund request submitted successfully', refund));
  });

  review = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const refund = await refundsService.reviewRefund(
      req.params['id']!,
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok(`Refund ${req.body.action}ed successfully`, refund));
  });

  process = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const refund = await refundsService.processRefund(
      req.params['id']!,
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Refund processed successfully', refund));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const refund = await refundsService.getById(req.params['id']!, authorizedBranches);
    return res.json(ApiResponse.ok('Refund details fetched successfully', refund));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await refundsService.getAll(req.query as any, authorizedBranches);
    return res.json(ApiResponse.ok('Refunds fetched successfully', result.refunds, result.meta));
  });
}

export const refundsController = new RefundsController();
