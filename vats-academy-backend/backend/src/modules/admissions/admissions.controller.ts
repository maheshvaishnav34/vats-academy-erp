// ============================================================
//  src/modules/admissions/admissions.controller.ts
//  HTTP controllers for Admission CRM & Application endpoints.
// ============================================================

import { Request, Response } from 'express';
import { admissionsService } from './admissions.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';

export class AdmissionsController {
  getAll = asyncHandler(async (req: Request, res: Response) => {
    const { applications, meta } = await admissionsService.getAll(req.query as any, req.user!.sub);
    return res.json(
      ApiResponse.ok('Applications retrieved successfully', applications, meta),
    );
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const application = await admissionsService.getById(req.params['id']!, req.user!.sub);
    return res.json(
      ApiResponse.ok('Application retrieved successfully', application),
    );
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const application = await admissionsService.create(
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.status(201).json(
      ApiResponse.created('Application submitted successfully', application),
    );
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const application = await admissionsService.update(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok('Application updated successfully', application),
    );
  });

  review = asyncHandler(async (req: Request, res: Response) => {
    const application = await admissionsService.review(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok('Application reviewed successfully', application),
    );
  });

  confirm = asyncHandler(async (req: Request, res: Response) => {
    const confirmed = await admissionsService.confirm(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok('Admission confirmed successfully', confirmed),
    );
  });

  convertToStudent = asyncHandler(async (req: Request, res: Response) => {
    const result = await admissionsService.convertToStudent(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok(result.message, result),
    );
  });

  addDocument = asyncHandler(async (req: Request, res: Response) => {
    const document = await admissionsService.addDocument(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.status(201).json(
      ApiResponse.created('Application document uploaded successfully', document),
    );
  });

  verifyDocument = asyncHandler(async (req: Request, res: Response) => {
    const verified = await admissionsService.verifyDocument(
      req.params['id']!,
      req.params['documentId']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok('Document verification updated successfully', verified),
    );
  });

  deleteDocument = asyncHandler(async (req: Request, res: Response) => {
    const result = await admissionsService.deleteDocument(
      req.params['id']!,
      req.params['documentId']!,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok('Document deleted successfully', result),
    );
  });

  getDocuments = asyncHandler(async (req: Request, res: Response) => {
    const documents = await admissionsService.getDocuments(req.params['id']!, req.user!.sub);
    return res.json(
      ApiResponse.ok('Application documents retrieved successfully', documents),
    );
  });

  getDashboardMetrics = asyncHandler(async (req: Request, res: Response) => {
    const metrics = await admissionsService.getDashboardMetrics(req.user!.sub);
    return res.json(
      ApiResponse.ok('CRM Dashboard metrics retrieved successfully', metrics),
    );
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const result = await admissionsService.delete(
      req.params['id']!,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(
      ApiResponse.ok('Application deleted successfully', result),
    );
  });
}

export const admissionsController = new AdmissionsController();
