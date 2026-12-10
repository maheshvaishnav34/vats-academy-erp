// ============================================================
//  src/modules/dashboard/dashboard.controller.ts
//  HTTP controller for Multi-Role Dashboards.
// ============================================================

import { Request, Response } from 'express';
import { dashboardService } from './dashboard.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';
import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';

export class DashboardController {
  getAdmin = asyncHandler(async (_req: Request, res: Response) => {
    const metrics = await dashboardService.getAdminDashboard();
    return res.json(ApiResponse.ok('Super Admin dashboard metrics fetched successfully', metrics));
  });

  getBranch = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    let targetBranchId = req.query['branchId'] as string | undefined;

    if (!targetBranchId) {
      // Fallback to user's primary or assigned branch
      const user = await prisma.user.findUnique({
        where: { id: req.user!.sub },
        select: { branchId: true },
      });
      targetBranchId = user?.branchId ?? undefined;
    }

    if (!targetBranchId) {
      if (authorizedBranches && authorizedBranches.length > 0) {
        targetBranchId = authorizedBranches[0];
      } else {
        const firstBranch = await prisma.branch.findFirst({ where: { deletedAt: null } });
        targetBranchId = firstBranch?.id;
      }
    }

    if (!targetBranchId) {
      throw ApiError.badRequest('No branch specified or available');
    }

    const metrics = await dashboardService.getBranchDashboard(targetBranchId, authorizedBranches);
    return res.json(ApiResponse.ok('Branch dashboard metrics fetched successfully', metrics));
  });

  getCounsellor = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const metrics = await dashboardService.getCounsellorDashboard(req.user!.sub, authorizedBranches);
    return res.json(ApiResponse.ok('Counsellor dashboard metrics fetched successfully', metrics));
  });

  getAccountant = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const metrics = await dashboardService.getAccountantDashboard(authorizedBranches);
    return res.json(ApiResponse.ok('Accountant dashboard metrics fetched successfully', metrics));
  });

  getStudent = asyncHandler(async (req: Request, res: Response) => {
    const metrics = await dashboardService.getStudentDashboard(req.user!.sub);
    return res.json(ApiResponse.ok('Student dashboard metrics fetched successfully', metrics));
  });
}

export const dashboardController = new DashboardController();
