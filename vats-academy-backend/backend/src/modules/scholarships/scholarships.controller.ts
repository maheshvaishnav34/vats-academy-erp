// ============================================================
//  src/modules/scholarships/scholarships.controller.ts
//  Controller for the Scholarships module.
// ============================================================

import { Request, Response } from 'express';
import { scholarshipsService } from './scholarships.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class ScholarshipsController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const scholarship = await scholarshipsService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('Scholarship created successfully', scholarship));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await scholarshipsService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Scholarships fetched successfully', result.scholarships, result.meta));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const scholarship = await scholarshipsService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('Scholarship details fetched successfully', scholarship));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const scholarship = await scholarshipsService.update(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Scholarship updated successfully', scholarship));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const scholarship = await scholarshipsService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Scholarship soft-deleted successfully', scholarship));
  });
}

export const scholarshipsController = new ScholarshipsController();
