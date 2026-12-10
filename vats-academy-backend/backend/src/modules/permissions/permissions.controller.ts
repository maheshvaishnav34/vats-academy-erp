// ============================================================
//  src/modules/permissions/permissions.controller.ts
//  HTTP controllers for Permission Management endpoints.
// ============================================================

import { Request, Response } from 'express';
import { permissionsService } from './permissions.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const permissionsController = {
  /**
   * GET /api/v1/permissions
   */
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await permissionsService.getAll(req.query as any);
    res.json(
      ApiResponse.ok('Permissions fetched successfully', result.permissions, result.meta),
    );
  }),

  /**
   * GET /api/v1/permissions/modules
   */
  getModules: asyncHandler(async (_req: Request, res: Response) => {
    const modules = await permissionsService.getModules();
    res.json(ApiResponse.ok('Permission modules fetched successfully', modules));
  }),

  /**
   * GET /api/v1/permissions/:id
   */
  getById: asyncHandler(async (req: Request, res: Response) => {
    const permission = await permissionsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Permission details fetched successfully', permission));
  }),

  /**
   * POST /api/v1/permissions
   */
  create: asyncHandler(async (req: Request, res: Response) => {
    const permission = await permissionsService.create(req.body);
    res.status(201).json(ApiResponse.created('Permission created successfully', permission));
  }),

  /**
   * PATCH /api/v1/permissions/:id
   */
  update: asyncHandler(async (req: Request, res: Response) => {
    const permission = await permissionsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Permission updated successfully', permission));
  }),

  /**
   * DELETE /api/v1/permissions/:id
   */
  delete: asyncHandler(async (req: Request, res: Response) => {
    await permissionsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Permission deleted successfully', null));
  }),
};
