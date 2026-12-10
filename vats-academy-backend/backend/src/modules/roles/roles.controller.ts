// ============================================================
//  src/modules/roles/roles.controller.ts
//  HTTP controllers for Role Management endpoints.
// ============================================================

import { Request, Response } from 'express';
import { rolesService } from './roles.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const rolesController = {
  /**
   * GET /api/v1/roles
   */
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await rolesService.getAll(req.query as any);
    res.json(ApiResponse.ok('Roles fetched successfully', result.roles, result.meta));
  }),

  /**
   * GET /api/v1/roles/:id
   */
  getById: asyncHandler(async (req: Request, res: Response) => {
    const role = await rolesService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Role details fetched successfully', role));
  }),

  /**
   * POST /api/v1/roles
   */
  create: asyncHandler(async (req: Request, res: Response) => {
    const role = await rolesService.create(req.body);
    res.status(201).json(ApiResponse.created('Role created successfully', role));
  }),

  /**
   * PATCH /api/v1/roles/:id
   */
  update: asyncHandler(async (req: Request, res: Response) => {
    const role = await rolesService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Role updated successfully', role));
  }),

  /**
   * DELETE /api/v1/roles/:id
   */
  delete: asyncHandler(async (req: Request, res: Response) => {
    await rolesService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Role deleted successfully', null));
  }),

  /**
   * GET /api/v1/roles/:id/permissions
   */
  getPermissions: asyncHandler(async (req: Request, res: Response) => {
    const permissions = await rolesService.getPermissions(req.params['id']!);
    res.json(ApiResponse.ok('Role permissions fetched successfully', permissions));
  }),

  /**
   * PUT /api/v1/roles/:id/permissions
   */
  assignPermissions: asyncHandler(async (req: Request, res: Response) => {
    const role = await rolesService.assignPermissions(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Permissions assigned to role successfully', role));
  }),

  /**
   * GET /api/v1/roles/:id/users
   */
  getUsers: asyncHandler(async (req: Request, res: Response) => {
    const users = await rolesService.getUsers(req.params['id']!);
    res.json(ApiResponse.ok('Role users fetched successfully', users));
  }),
};
