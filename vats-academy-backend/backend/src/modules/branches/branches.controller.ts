// ============================================================
//  src/modules/branches/branches.controller.ts
//  HTTP request handlers for the Branches module.
// ============================================================

import { Request, Response } from 'express';
import { branchesService } from './branches.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const branchesController = {
  /**
   * GET /api/v1/branches
   */
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await branchesService.getAll(req.query, req.user!.sub);
    res.json(ApiResponse.ok('Branches fetched successfully', result.data, result.meta));
  }),

  /**
   * GET /api/v1/branches/:id
   */
  getById: asyncHandler(async (req: Request, res: Response) => {
    const branch = await branchesService.getById(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Branch details fetched successfully', branch));
  }),

  /**
   * POST /api/v1/branches
   */
  create: asyncHandler(async (req: Request, res: Response) => {
    const branch = await branchesService.create(req.body, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.status(201).json(ApiResponse.created('Branch created successfully', branch));
  }),

  /**
   * PATCH /api/v1/branches/:id
   */
  update: asyncHandler(async (req: Request, res: Response) => {
    const branch = await branchesService.update(req.params['id']!, req.body, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.json(ApiResponse.ok('Branch updated successfully', branch));
  }),

  /**
   * PATCH /api/v1/branches/:id/status
   */
  updateStatus: asyncHandler(async (req: Request, res: Response) => {
    const branch = await branchesService.updateStatus(
      req.params['id']!,
      req.body.isActive,
      req.user!.sub,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.json(ApiResponse.ok('Branch status updated successfully', branch));
  }),

  /**
   * DELETE /api/v1/branches/:id
   */
  delete: asyncHandler(async (req: Request, res: Response) => {
    await branchesService.delete(req.params['id']!, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.json(ApiResponse.ok('Branch deleted successfully', null));
  }),

  /**
   * GET /api/v1/branches/:id/users
   */
  getBranchUsers: asyncHandler(async (req: Request, res: Response) => {
    const result = await branchesService.getBranchUsers(
      req.params['id']!,
      req.query,
      req.user!.sub,
    );
    res.json(ApiResponse.ok('Branch users fetched successfully', result.data, result.meta));
  }),

  /**
   * POST /api/v1/branches/:id/users
   */
  assignUser: asyncHandler(async (req: Request, res: Response) => {
    const assignment = await branchesService.assignUser(
      req.params['id']!,
      req.body,
      req.user!.sub,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.status(201).json(ApiResponse.created('User assigned to branch successfully', assignment));
  }),

  /**
   * DELETE /api/v1/branches/:id/users/:userId
   */
  removeUser: asyncHandler(async (req: Request, res: Response) => {
    await branchesService.removeUser(req.params['id']!, req.params['userId']!, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.json(ApiResponse.ok('User removed from branch successfully', null));
  }),

  /**
   * PATCH /api/v1/branches/:id/users/:userId/primary
   */
  setDefaultBranch: asyncHandler(async (req: Request, res: Response) => {
    await branchesService.setDefaultBranch(
      req.params['id']!,
      req.params['userId']!,
      req.user!.sub,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.json(ApiResponse.ok('Default primary branch set successfully', null));
  }),

  /**
   * GET /api/v1/branches/users/:userId
   */
  getUserBranches: asyncHandler(async (req: Request, res: Response) => {
    const targetUserId = req.params['userId'] ?? req.user!.sub;
    const result = await branchesService.getUserBranches(targetUserId, req.user!.sub);
    res.json(ApiResponse.ok('User branches fetched successfully', result));
  }),
};
