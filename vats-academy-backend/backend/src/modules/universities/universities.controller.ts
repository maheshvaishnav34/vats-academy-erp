// ============================================================
//  src/modules/universities/universities.controller.ts
//  HTTP controller layer for the University module.
// ============================================================

import { Request, Response } from 'express';
import { universitiesService } from './universities.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class UniversitiesController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const university = await universitiesService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('University created successfully', university));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const university = await universitiesService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('University details fetched successfully', university));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await universitiesService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Universities fetched successfully', result.universities, result.meta));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const university = await universitiesService.update(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('University updated successfully', university));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const university = await universitiesService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('University soft-deleted successfully', university));
  });

  restore = asyncHandler(async (req: Request, res: Response) => {
    const university = await universitiesService.restore(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('University restored successfully', university));
  });

  getColleges = asyncHandler(async (req: Request, res: Response) => {
    const page = Number(req.query['page']) || 1;
    const limit = Number(req.query['limit']) || 20;
    const result = await universitiesService.getColleges(req.params['id']!, page, limit);
    return res.json(ApiResponse.ok('Colleges fetched successfully', result.colleges, result.meta));
  });

  getCourses = asyncHandler(async (req: Request, res: Response) => {
    const courses = await universitiesService.getCourses(req.params['id']!);
    return res.json(ApiResponse.ok('Courses fetched successfully', courses));
  });
}

export const universitiesController = new UniversitiesController();
