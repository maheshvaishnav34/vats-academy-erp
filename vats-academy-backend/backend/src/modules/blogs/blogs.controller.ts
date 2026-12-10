// src/modules/blogs/blogs.controller.ts
import { Request, Response } from 'express';
import { blogsService } from './blogs.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const blogsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await blogsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('Blogs list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await blogsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('Blogs fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await blogsService.create(req.body);
    res.status(201).json(ApiResponse.created('Blogs created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await blogsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('Blogs updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await blogsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('Blogs deleted', null));
  }),
};
