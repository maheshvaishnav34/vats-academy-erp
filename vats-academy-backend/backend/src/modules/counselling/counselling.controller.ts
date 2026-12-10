// src/modules/counselling/counselling.controller.ts
import { Request, Response } from 'express';
import { counsellingService } from './counselling.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const counsellingController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await counsellingService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Counselling list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await counsellingService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Counselling fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await counsellingService.create(req.body);
    res.status(201).json(ApiResponse.created('Counselling created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await counsellingService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Counselling updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await counsellingService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Counselling deleted', null));
  }),
};
