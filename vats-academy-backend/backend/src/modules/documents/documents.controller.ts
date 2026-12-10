// src/modules/documents/documents.controller.ts
import { Request, Response } from 'express';
import { documentsService } from './documents.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const documentsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await documentsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Documents list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await documentsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Documents fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await documentsService.create(req.body);
    res.status(201).json(ApiResponse.created('Documents created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await documentsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Documents updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await documentsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Documents deleted', null));
  }),
};
