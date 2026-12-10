// ============================================================
//  src/modules/courses/courses.controller.ts
//  HTTP controller layer for the Course module.
// ============================================================

import { Request, Response } from 'express';
import { coursesService } from './courses.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class CoursesController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const course = await coursesService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('Course created successfully', course));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const course = await coursesService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('Course details fetched successfully', course));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await coursesService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Courses fetched successfully', result.courses, result.meta));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const course = await coursesService.update(req.params['id']!, req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Course updated successfully', course));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const course = await coursesService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Course soft-deleted successfully', course));
  });

  restore = asyncHandler(async (req: Request, res: Response) => {
    const course = await coursesService.restore(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Course restored successfully', course));
  });

  mapToUniversity = asyncHandler(async (req: Request, res: Response) => {
    const mapping = await coursesService.mapToUniversity(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Course mapped to university successfully', mapping));
  });

  mapToCollege = asyncHandler(async (req: Request, res: Response) => {
    const mapping = await coursesService.mapToCollege(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Course mapped to college successfully', mapping));
  });

  removeOffering = asyncHandler(async (req: Request, res: Response) => {
    const result = await coursesService.removeOffering(req.params['offeringId']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok(result.message, result));
  });
}

export const coursesController = new CoursesController();
