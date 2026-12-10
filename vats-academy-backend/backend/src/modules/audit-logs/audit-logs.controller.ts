// src/modules/audit-logs/audit-logs.controller.ts
import { Request, Response } from 'express';
import { auditLogsService } from './audit-logs.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const auditLogsController = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await auditLogsService.getAll({ ...req.query, branchId: req.branchId });
    res.json(ApiResponse.ok('AuditLogs list fetched', result.data, result.meta));
  }),
  getById: asyncHandler(async (req: Request, res: Response) => {
    const record = await auditLogsService.getById(req.params['id']!);
    res.json(ApiResponse.ok('AuditLogs fetched', record));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const record = await auditLogsService.create(req.body);
    res.status(201).json(ApiResponse.created('AuditLogs created', record));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const record = await auditLogsService.update(req.params['id']!, req.body);
    res.json(ApiResponse.ok('AuditLogs updated', record));
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    await auditLogsService.delete(req.params['id']!);
    res.json(ApiResponse.ok('AuditLogs deleted', null));
  }),
};
