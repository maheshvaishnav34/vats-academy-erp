// ============================================================
//  src/modules/users/users.controller.ts
//  HTTP controllers for User RBAC assignments.
// ============================================================

import { Request, Response } from 'express';
import { usersService } from './users.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';

export const usersController = {
  /**
   * GET /api/v1/users
   */
  listUsers: asyncHandler(async (req: Request, res: Response) => {
    const result = await usersService.listUsers(req.query as any);
    res.json(ApiResponse.ok('Staff users fetched successfully', result.items, result.pagination));
  }),

  /**
   * POST /api/v1/users
   */
  createUser: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await usersService.createStaffUser(req.body, req.user.sub);
    res.status(201).json(ApiResponse.created('Staff user created successfully', result));
  }),

  /**
   * PATCH /api/v1/users/:id/status
   */
  updateUserStatus: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await usersService.updateUserStatus(req.params['id']!, req.body.isActive, req.user.sub);
    res.json(ApiResponse.ok('User status updated successfully', result));
  }),

  /**
   * GET /api/v1/users/:id/roles
   */
  getUserRoles: asyncHandler(async (req: Request, res: Response) => {
    const result = await usersService.getUserRoles(req.params['id']!);
    res.json(ApiResponse.ok('User roles fetched successfully', result));
  }),

  /**
   * PUT /api/v1/users/:id/roles
   */
  assignUserRoles: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await usersService.assignUserRoles(
      req.params['id']!,
      req.body,
      req.user.sub,
    );
    res.json(ApiResponse.ok('User roles assigned successfully', result));
  }),

  /**
   * GET /api/v1/users/:id/permissions
   */
  getUserPermissions: asyncHandler(async (req: Request, res: Response) => {
    const result = await usersService.getUserPermissions(req.params['id']!);
    res.json(ApiResponse.ok('User effective permissions fetched successfully', result));
  }),

  /**
   * PUT /api/v1/users/:id/branches
   */
  assignUserBranches: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await usersService.assignUserBranches(
      req.params['id']!,
      req.body,
      req.user.sub,
    );
    res.json(ApiResponse.ok('User branches assigned successfully', result));
  }),

  /**
   * PUT /api/v1/users/:id/permissions
   */
  assignUserPermissions: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await usersService.assignUserPermissions(
      req.params['id']!,
      req.body,
      req.user.sub,
    );
    res.json(ApiResponse.ok('User permission overrides assigned successfully', result));
  }),

  /**
   * GET /api/v1/users/:id/branches
   */
  getUserBranches: asyncHandler(async (req: Request, res: Response) => {
    const result = await usersService.getUserBranches(req.params['id']!);
    res.json(ApiResponse.ok('User branches fetched successfully', result));
  }),
};
