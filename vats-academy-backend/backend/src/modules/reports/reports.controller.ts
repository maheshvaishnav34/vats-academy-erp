// ============================================================
//  src/modules/reports/reports.controller.ts
//  HTTP controller for Centralized Reporting.
// ============================================================

import { Request, Response } from 'express';
import { reportsService } from './reports.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';
import fs from 'fs';
import { ApiError } from '../../utils/ApiError';

export class ReportsController {
  // ─── Students ─────────────────────────────────────────────
  getStudentReport = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await reportsService.getStudentReport(req.query as any, authorizedBranches);
    return res.json(
      ApiResponse.ok('Student report fetched successfully', {
        students: result.students,
        statusDistribution: result.statusDistribution,
      }, result.meta),
    );
  });

  exportStudentsCsv = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const csv = await reportsService.exportStudentsCsv(req.query as any, authorizedBranches);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="students-report.csv"');
    return res.status(200).send(csv);
  });

  // ─── Admissions ───────────────────────────────────────────
  getAdmissionReport = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await reportsService.getAdmissionReport(req.query as any, authorizedBranches);
    return res.json(
      ApiResponse.ok('Admission report fetched successfully', {
        leads: result.leads,
        sourceBreakdown: result.sourceBreakdown,
        statusBreakdown: result.statusBreakdown,
      }, result.meta),
    );
  });

  exportAdmissionsCsv = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const csv = await reportsService.exportAdmissionsCsv(req.query as any, authorizedBranches);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="admissions-report.csv"');
    return res.status(200).send(csv);
  });

  // ─── Finances ─────────────────────────────────────────────
  getFinanceReport = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await reportsService.getFinanceReport(req.query as any, authorizedBranches);
    return res.json(
      ApiResponse.ok('Finance report fetched successfully', {
        payments: result.payments,
        methodBreakdown: result.methodBreakdown,
        agingSummary: result.agingSummary,
      }, result.meta),
    );
  });

  exportFinancesCsv = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const csv = await reportsService.exportFinancesCsv(req.query as any, authorizedBranches);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="finances-report.csv"');
    return res.status(200).send(csv);
  });

  // ─── Operations ───────────────────────────────────────────
  getOperationsReport = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const result = await reportsService.getOperationsReport(req.query as any, authorizedBranches);
    return res.json(ApiResponse.ok('Operations report fetched successfully', result.logs, result.meta));
  });

  // ─── Export Jobs ──────────────────────────────────────────
  createExportJob = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const job = await reportsService.createExportJob(req.body, req.user!.sub, authorizedBranches);
    return res.status(201).json(ApiResponse.created('Export job submitted successfully', job));
  });

  getExportJob = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const job = await reportsService.getExportJob(req.params['id']!, req.user!.sub, authorizedBranches);
    return res.json(ApiResponse.ok('Export job details fetched successfully', job));
  });

  downloadExportJob = asyncHandler(async (req: Request, res: Response) => {
    const authorizedBranches = await getUserAuthorizedBranches(req.user!.sub);
    const job = await reportsService.getExportJob(req.params['id']!, req.user!.sub, authorizedBranches);

    if (job.status !== 'completed' || !job.filePath || !fs.existsSync(job.filePath)) {
      throw ApiError.badRequest('Export file is not ready or has expired');
    }

    return res.download(job.filePath, job.fileName);
  });
}

export const reportsController = new ReportsController();
