// ============================================================
//  src/modules/fee-structures/fee-structures.controller.ts
//  Controller for Fee Categories and Fee Structures.
// ============================================================

import { Request, Response } from 'express';
import { feeStructuresService } from './fee-structures.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export class FeeStructuresController {
  // ─── Categories ───────────────────────────────────────────
  createCategory = asyncHandler(async (req: Request, res: Response) => {
    const category = await feeStructuresService.createCategory(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('Fee category created successfully', category));
  });

  getAllCategories = asyncHandler(async (req: Request, res: Response) => {
    const result = await feeStructuresService.getAllCategories(req.query as any);
    return res.json(ApiResponse.ok('Fee categories fetched successfully', result.categories, result.meta));
  });

  getCategoryById = asyncHandler(async (req: Request, res: Response) => {
    const category = await feeStructuresService.getCategoryById(req.params['id']!);
    return res.json(ApiResponse.ok('Fee category details fetched successfully', category));
  });

  updateCategory = asyncHandler(async (req: Request, res: Response) => {
    const category = await feeStructuresService.updateCategory(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Fee category updated successfully', category));
  });

  // ─── Fee Structures ───────────────────────────────────────
  create = asyncHandler(async (req: Request, res: Response) => {
    const feeStructure = await feeStructuresService.create(req.body, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(201).json(ApiResponse.created('Fee structure created successfully', feeStructure));
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const result = await feeStructuresService.getAll(req.query as any);
    return res.json(ApiResponse.ok('Fee structures fetched successfully', result.feeStructures, result.meta));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const feeStructure = await feeStructuresService.getById(req.params['id']!);
    return res.json(ApiResponse.ok('Fee structure details fetched successfully', feeStructure));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const feeStructure = await feeStructuresService.update(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.json(ApiResponse.ok('Fee structure updated successfully', feeStructure));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const feeStructure = await feeStructuresService.delete(req.params['id']!, req.user?.sub, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.json(ApiResponse.ok('Fee structure soft-deleted successfully', feeStructure));
  });

  clone = asyncHandler(async (req: Request, res: Response) => {
    const cloned = await feeStructuresService.cloneStructure(
      req.params['id']!,
      req.body,
      req.user?.sub,
      {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    );
    return res.status(201).json(ApiResponse.created('Fee structure cloned successfully', cloned));
  });
}

export const feeStructuresController = new FeeStructuresController();
