// src/modules/cms/cms.controller.ts
import { Request, Response } from 'express';
import { cmsService } from './cms.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const cmsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await cmsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Cms list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await cmsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Cms fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await cmsService.create(req.body);
    res.status(201).json(ApiResponse.created('Cms created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await cmsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Cms updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await cmsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Cms deleted', null));
  }),
};
