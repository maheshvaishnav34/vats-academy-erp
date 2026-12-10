// ============================================================
//  src/modules/students/students.controller.ts
//  Express request handlers for the Student Management module.
// ============================================================

import { Request, Response } from 'express';
import { studentsService } from './students.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import fs from 'fs';
import path from 'path';

export const studentsController = {
  /**
   * GET /api/v1/students
   */
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const result = await studentsService.getAll(req.query, req.user!.sub);
    res.json(ApiResponse.ok('Students fetched successfully', result.data, result.meta));
  }),

  /**
   * GET /api/v1/students/dashboard
   */
  getDashboardMetrics: asyncHandler(async (req: Request, res: Response) => {
    const metrics = await studentsService.getDashboardMetrics(req.user!.sub);
    res.json(ApiResponse.ok('Student dashboard metrics fetched successfully', metrics));
  }),

  /**
   * GET /api/v1/students/export
   */
  exportStudents: asyncHandler(async (req: Request, res: Response) => {
    const csvData = await studentsService.exportStudents(req.query, req.user!.sub);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="students_export.csv"');
    res.status(200).send(csvData);
  }),

  /**
   * GET /api/v1/students/:id
   */
  getById: asyncHandler(async (req: Request, res: Response) => {
    const student = await studentsService.getById(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student details fetched successfully', student));
  }),

  /**
   * POST /api/v1/students
   */
  create: asyncHandler(async (req: Request, res: Response) => {
    const student = await studentsService.create(req.body, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.status(201).json(ApiResponse.created('Student created successfully', student));
  }),

  /**
   * PATCH /api/v1/students/:id
   */
  update: asyncHandler(async (req: Request, res: Response) => {
    const student = await studentsService.update(req.params['id']!, req.body, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.json(ApiResponse.ok('Student profile updated successfully', student));
  }),

  /**
   * PATCH /api/v1/students/:id/status
   */
  updateStatus: asyncHandler(async (req: Request, res: Response) => {
    const student = await studentsService.updateStatus(
      req.params['id']!,
      req.body.status,
      req.user!.sub,
      req.body.reason,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.json(ApiResponse.ok('Student status updated successfully', student));
  }),

  /**
   * DELETE /api/v1/students/:id
   */
  delete: asyncHandler(async (req: Request, res: Response) => {
    await studentsService.delete(req.params['id']!, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.json(ApiResponse.ok('Student deleted successfully', null));
  }),

  /**
   * POST /api/v1/students/:id/restore
   */
  restore: asyncHandler(async (req: Request, res: Response) => {
    const student = await studentsService.restore(req.params['id']!, req.user!.sub, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.json(ApiResponse.ok('Student restored successfully', student));
  }),

  /**
   * POST /api/v1/students/:id/transfer
   */
  transferBranch: asyncHandler(async (req: Request, res: Response) => {
    const result = await studentsService.transferBranch(
      req.params['id']!,
      req.body.toBranchId,
      req.body.reason,
      req.user!.sub,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.json(ApiResponse.ok('Student transferred successfully', result));
  }),

  /**
   * GET /api/v1/students/:id/transfer-history
   */
  getTransferHistory: asyncHandler(async (req: Request, res: Response) => {
    const history = await studentsService.getTransferHistory(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student transfer history fetched successfully', history));
  }),

  /**
   * PATCH /api/v1/students/:id/link-user
   */
  linkUser: asyncHandler(async (req: Request, res: Response) => {
    const student = await studentsService.linkUser(
      req.params['id']!,
      req.body.userId,
      req.user!.sub,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.json(ApiResponse.ok('Student user account link updated successfully', student));
  }),

  /* ─── Addresses ────────────────────────────────────────── */
  getAddresses: asyncHandler(async (req: Request, res: Response) => {
    const addresses = await studentsService.getAddresses(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student addresses fetched successfully', addresses));
  }),

  createAddress: asyncHandler(async (req: Request, res: Response) => {
    const address = await studentsService.createAddress(req.params['id']!, req.body, req.user!.sub);
    res.status(201).json(ApiResponse.created('Student address created successfully', address));
  }),

  updateAddress: asyncHandler(async (req: Request, res: Response) => {
    const address = await studentsService.updateAddress(
      req.params['id']!,
      req.params['addressId']!,
      req.body,
      req.user!.sub,
    );
    res.json(ApiResponse.ok('Student address updated successfully', address));
  }),

  deleteAddress: asyncHandler(async (req: Request, res: Response) => {
    await studentsService.deleteAddress(req.params['id']!, req.params['addressId']!, req.user!.sub);
    res.json(ApiResponse.ok('Student address deleted successfully', null));
  }),

  /* ─── Guardians ────────────────────────────────────────── */
  getGuardians: asyncHandler(async (req: Request, res: Response) => {
    const guardians = await studentsService.getGuardians(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student guardians fetched successfully', guardians));
  }),

  createGuardian: asyncHandler(async (req: Request, res: Response) => {
    const guardian = await studentsService.createGuardian(req.params['id']!, req.body, req.user!.sub);
    res.status(201).json(ApiResponse.created('Student guardian created successfully', guardian));
  }),

  updateGuardian: asyncHandler(async (req: Request, res: Response) => {
    const guardian = await studentsService.updateGuardian(
      req.params['id']!,
      req.params['guardianId']!,
      req.body,
      req.user!.sub,
    );
    res.json(ApiResponse.ok('Student guardian updated successfully', guardian));
  }),

  deleteGuardian: asyncHandler(async (req: Request, res: Response) => {
    await studentsService.deleteGuardian(req.params['id']!, req.params['guardianId']!, req.user!.sub);
    res.json(ApiResponse.ok('Student guardian deleted successfully', null));
  }),

  /* ─── Academic History ─────────────────────────────────── */
  getAcademicHistory: asyncHandler(async (req: Request, res: Response) => {
    const history = await studentsService.getAcademicHistory(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student academic history fetched successfully', history));
  }),

  createAcademicHistory: asyncHandler(async (req: Request, res: Response) => {
    const history = await studentsService.createAcademicHistory(req.params['id']!, req.body, req.user!.sub);
    res.status(201).json(ApiResponse.created('Academic qualification record created successfully', history));
  }),

  updateAcademicHistory: asyncHandler(async (req: Request, res: Response) => {
    const history = await studentsService.updateAcademicHistory(
      req.params['id']!,
      req.params['historyId']!,
      req.body,
      req.user!.sub,
    );
    res.json(ApiResponse.ok('Academic qualification record updated successfully', history));
  }),

  deleteAcademicHistory: asyncHandler(async (req: Request, res: Response) => {
    await studentsService.deleteAcademicHistory(req.params['id']!, req.params['historyId']!, req.user!.sub);
    res.json(ApiResponse.ok('Academic qualification record deleted successfully', null));
  }),

  /* ─── Documents ────────────────────────────────────────── */
  getDocuments: asyncHandler(async (req: Request, res: Response) => {
    const documents = await studentsService.getDocuments(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student documents fetched successfully', documents));
  }),

  createDocument: asyncHandler(async (req: Request, res: Response) => {
    const document = await studentsService.createDocument(req.params['id']!, req.body, req.user!.sub);
    res.status(201).json(ApiResponse.created('Document registered successfully', document));
  }),

  downloadDocument: asyncHandler(async (req: Request, res: Response) => {
    const doc = await studentsService.getDocumentForDownload(
      req.params['id']!,
      req.params['docId']!,
      req.user!.sub,
    );

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.name)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (fs.existsSync(doc.filePath)) {
      res.sendFile(path.resolve(doc.filePath));
    } else {
      // In case physical file is not on disk (e.g. test environment or cloud dummy), return structured info
      res.json(ApiResponse.ok('Document metadata', doc));
    }
  }),

  verifyDocument: asyncHandler(async (req: Request, res: Response) => {
    const document = await studentsService.verifyDocument(
      req.params['id']!,
      req.params['docId']!,
      req.body,
      req.user!.sub,
      {
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      },
    );
    res.json(ApiResponse.ok('Document verification status updated successfully', document));
  }),

  deleteDocument: asyncHandler(async (req: Request, res: Response) => {
    await studentsService.deleteDocument(req.params['id']!, req.params['docId']!, req.user!.sub);
    res.json(ApiResponse.ok('Document deleted successfully', null));
  }),

  /* ─── Notes ────────────────────────────────────────────── */
  getNotes: asyncHandler(async (req: Request, res: Response) => {
    const notes = await studentsService.getNotes(req.params['id']!, req.user!.sub);
    res.json(ApiResponse.ok('Student notes fetched successfully', notes));
  }),

  createNote: asyncHandler(async (req: Request, res: Response) => {
    const note = await studentsService.createNote(req.params['id']!, req.user!.sub, req.body);
    res.status(201).json(ApiResponse.created('Student note created successfully', note));
  }),

  updateNote: asyncHandler(async (req: Request, res: Response) => {
    const note = await studentsService.updateNote(
      req.params['id']!,
      req.params['noteId']!,
      req.body,
      req.user!.sub,
    );
    res.json(ApiResponse.ok('Student note updated successfully', note));
  }),

  deleteNote: asyncHandler(async (req: Request, res: Response) => {
    await studentsService.deleteNote(req.params['id']!, req.params['noteId']!, req.user!.sub);
    res.json(ApiResponse.ok('Student note deleted successfully', null));
  }),
};
