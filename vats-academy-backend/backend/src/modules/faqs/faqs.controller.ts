// src/modules/faqs/faqs.controller.ts
import { Request, Response } from 'express';
import { faqsService } from './faqs.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const faqsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await faqsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Faqs list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await faqsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Faqs fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await faqsService.create(req.body);
    res.status(201).json(ApiResponse.created('Faqs created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await faqsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Faqs updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await faqsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Faqs deleted', null));
  }),
};
