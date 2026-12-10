// src/modules/comparisons/comparisons.controller.ts
import { Request, Response } from 'express';
import { comparisonsService } from './comparisons.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const comparisonsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await comparisonsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Comparisons list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await comparisonsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Comparisons fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await comparisonsService.create(req.body);
    res.status(201).json(ApiResponse.created('Comparisons created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await comparisonsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Comparisons updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await comparisonsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Comparisons deleted', null));
  }),
};
