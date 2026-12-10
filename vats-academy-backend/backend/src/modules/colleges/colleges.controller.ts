// ============================================================
//  src/modules/colleges/colleges.controller.ts
//  HTTP controller layer for the College module.
// ============================================================

import { Request, Response } from 'express';
import { collegesService } from './colleges.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class CollegesController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const college = await collegesService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('College created successfully', college));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const college = await collegesService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('College details fetched successfully', college));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await collegesService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Colleges fetched successfully', result.colleges, result.meta));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const college = await collegesService.update(req.params['id']!, req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('College updated successfully', college));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const college = await collegesService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('College soft-deleted successfully', college));
  });

  restore = asyncHandler(async (req: Request, res: Response) => {
    const college = await collegesService.restore(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('College restored successfully', college));
  });

  getCourses = asyncHandler(async (req: Request, res: Response) => {
    const courses = await collegesService.getCourses(req.params['id']!);
    return res.json(ApiResponse.ok('College courses fetched successfully', courses));
  });
}

export const collegesController = new CollegesController();
