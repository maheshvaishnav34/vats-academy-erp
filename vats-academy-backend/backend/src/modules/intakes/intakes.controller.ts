// ============================================================
//  src/modules/intakes/intakes.controller.ts
//  HTTP controller layer for the Intake module.
// ============================================================

import { Request, Response } from 'express';
import { intakesService } from './intakes.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class IntakesController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const intake = await intakesService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('Intake created successfully', intake));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const intake = await intakesService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('Intake details fetched successfully', intake));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await intakesService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Intakes fetched successfully', result.intakes, result.meta));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const intake = await intakesService.update(req.params['id']!, req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Intake updated successfully', intake));
  });

  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const intake = await intakesService.updateStatus(
      req.params['id']!,
      req.body.status,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Intake status updated successfully', intake));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const intake = await intakesService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Intake soft-deleted successfully', intake));
  });

  restore = asyncHandler(async (req: Request, res: Response) => {
    const intake = await intakesService.restore(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Intake restored successfully', intake));
  });
}

export const intakesController = new IntakesController();
