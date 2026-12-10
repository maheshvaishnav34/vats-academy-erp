// ============================================================
//  src/modules/academic-sessions/academic-sessions.controller.ts
//  HTTP controller layer for the Academic Session module.
// ============================================================

import { Request, Response } from 'express';
import { academicSessionsService } from './academic-sessions.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class AcademicSessionsController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const session = await academicSessionsService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('Academic session created successfully', session));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const session = await academicSessionsService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('Academic session details fetched successfully', session));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await academicSessionsService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Academic sessions fetched successfully', result.sessions, result.meta));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const session = await academicSessionsService.update(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Academic session updated successfully', session));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const session = await academicSessionsService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Academic session soft-deleted successfully', session));
  });

  restore = asyncHandler(async (req: Request, res: Response) => {
    const session = await academicSessionsService.restore(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Academic session restored successfully', session));
  });
}

export const academicSessionsController = new AcademicSessionsController();
