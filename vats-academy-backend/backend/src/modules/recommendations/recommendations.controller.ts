// src/modules/recommendations/recommendations.controller.ts
import { Request, Response } from 'express';
import { recommendationsService } from './recommendations.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const recommendationsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await recommendationsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Recommendations list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await recommendationsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Recommendations fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await recommendationsService.create(req.body);
    res.status(201).json(ApiResponse.created('Recommendations created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await recommendationsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Recommendations updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await recommendationsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Recommendations deleted', null));
  }),
};
