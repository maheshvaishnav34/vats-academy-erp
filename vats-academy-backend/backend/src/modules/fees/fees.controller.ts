// ============================================================
//  src/modules/fees/fees.controller.ts
//  HTTP controller for Student Fee Allocations.
// ============================================================

import { Request, Response } from 'express';
import { feesService } from './fees.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';

export class FeesController {
  createAllocation = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const allocation = await feesService.createAllocation(
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Student fee allocated successfully', allocation));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const allocation = await feesService.getById(req.params['id']!, authorizedBranches);
    return res.json(ApiResponse.ok('Fee allocation details fetched successfully', allocation));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await feesService.getAll(req.query as any, authorizedBranches);
    return res.json(ApiResponse.ok('Fee allocations fetched successfully', result.allocations, result.meta));
  });

  applyWaiver = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const updated = await feesService.applyWaiver(
      req.params['id']!,
      req.body,
      req.user?.sub,
      authorizedBranches,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Fee waiver applied successfully', updated));
  });

  getStudentLedger = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const ledger = await feesService.getStudentLedger(req.params['studentId']!, authorizedBranches);
    return res.json(ApiResponse.ok('Student fee ledger fetched successfully', ledger));
  });
}

export const feesController = new FeesController();
