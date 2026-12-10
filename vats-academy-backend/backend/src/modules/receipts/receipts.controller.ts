// ============================================================
//  src/modules/receipts/receipts.controller.ts
//  HTTP controller for the Receipts module.
// ============================================================

import { Request, Response } from 'express';
import { receiptsService } from './receipts.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';

export class ReceiptsController {
  getById = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const receipt = await receiptsService.getById(req.params['id']!, authorizedBranches);
    return res.json(ApiResponse.ok('Receipt details fetched successfully', receipt));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await receiptsService.getAll(req.query as any, authorizedBranches);
    return res.json(ApiResponse.ok('Receipts fetched successfully', result.receipts, result.meta));
  });

  cancel = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const receipt = await receiptsService.cancel(
      req.params['id']!,
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Receipt cancelled successfully', receipt));
  });
}

export const receiptsController = new ReceiptsController();
