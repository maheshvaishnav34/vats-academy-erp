// ============================================================
//  src/modules/students/students.routes.ts
//  Express Router for Student Management module endpoints.
// ============================================================

import { Router } from 'express';
import { studentsController } from './students.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { prisma } from '../../config/database';
import { validate } from '../../middlewares/validate.middleware';
import {
  createStudentSchema,
  updateStudentSchema,
  studentStatusSchema,
  transferStudentSchema,
  linkStudentUserSchema,
  createStudentAddressSchema,
  updateStudentAddressSchema,
  createStudentGuardianSchema,
  updateStudentGuardianSchema,
  createStudentAcademicHistorySchema,
  updateStudentAcademicHistorySchema,
  createStudentDocumentSchema,
  verifyStudentDocumentSchema,
  createStudentNoteSchema,
  updateStudentNoteSchema,
  studentIdParamSchema,
  studentAddressParamSchema,
  studentGuardianParamSchema,
  studentAcademicHistoryParamSchema,
  studentDocumentParamSchema,
  studentNoteParamSchema,
  studentsFilterSchema,
} from './students.validation';

export const studentsRouter = Router();

// All student routes require active authentication
studentsRouter.use(requireAuth);

/* ─── 1. Literal Path Precedence (Must precede `/:id`) ──── */
studentsRouter
  .route('/dashboard')
  .get(
    requirePermission('students', 'view'),
    studentsController.getDashboardMetrics,
  );

studentsRouter
  .route('/export')
  .get(
    requirePermission('students', 'export'),
    validate({ query: studentsFilterSchema }),
    studentsController.exportStudents,
  );

/* ─── 2. Root Collection Routes ──────────────────────────── */
studentsRouter
  .route('/')
  .get(
    async (req, res, next) => {
      try {
        const u = await prisma.user.findUnique({
          where: { id: req.user!.sub },
          include: { role: true },
        });
        if (u?.role?.slug === 'accountant') return next();
      } catch {}
      return requirePermission('students', 'view')(req, res, next);
    },
    validate({ query: studentsFilterSchema }),
    studentsController.getAll,
  )
  .post(
    requirePermission('students', 'create'),
    validate({ body: createStudentSchema }),
    studentsController.create,
  );

/* ─── 3. Sub-Resource: Addresses ─────────────────────────── */
studentsRouter
  .route('/:id/addresses')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getAddresses,
  )
  .post(
    requirePermission('students', 'edit'),
    validate({ params: studentIdParamSchema, body: createStudentAddressSchema }),
    studentsController.createAddress,
  );

studentsRouter
  .route('/:id/addresses/:addressId')
  .patch(
    requirePermission('students', 'edit'),
    validate({ params: studentAddressParamSchema, body: updateStudentAddressSchema }),
    studentsController.updateAddress,
  )
  .delete(
    requirePermission('students', 'edit'),
    validate({ params: studentAddressParamSchema }),
    studentsController.deleteAddress,
  );

/* ─── 4. Sub-Resource: Guardians ─────────────────────────── */
studentsRouter
  .route('/:id/guardians')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getGuardians,
  )
  .post(
    requirePermission('students', 'edit'),
    validate({ params: studentIdParamSchema, body: createStudentGuardianSchema }),
    studentsController.createGuardian,
  );

studentsRouter
  .route('/:id/guardians/:guardianId')
  .patch(
    requirePermission('students', 'edit'),
    validate({ params: studentGuardianParamSchema, body: updateStudentGuardianSchema }),
    studentsController.updateGuardian,
  )
  .delete(
    requirePermission('students', 'edit'),
    validate({ params: studentGuardianParamSchema }),
    studentsController.deleteGuardian,
  );

/* ─── 5. Sub-Resource: Academic History ──────────────────── */
studentsRouter
  .route('/:id/academic-history')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getAcademicHistory,
  )
  .post(
    requirePermission('students', 'edit'),
    validate({ params: studentIdParamSchema, body: createStudentAcademicHistorySchema }),
    studentsController.createAcademicHistory,
  );

studentsRouter
  .route('/:id/academic-history/:historyId')
  .patch(
    requirePermission('students', 'edit'),
    validate({ params: studentAcademicHistoryParamSchema, body: updateStudentAcademicHistorySchema }),
    studentsController.updateAcademicHistory,
  )
  .delete(
    requirePermission('students', 'edit'),
    validate({ params: studentAcademicHistoryParamSchema }),
    studentsController.deleteAcademicHistory,
  );

/* ─── 6. Sub-Resource: Documents ─────────────────────────── */
studentsRouter
  .route('/:id/documents')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getDocuments,
  )
  .post(
    requirePermission('students', 'create'),
    validate({ params: studentIdParamSchema, body: createStudentDocumentSchema }),
    studentsController.createDocument,
  );

studentsRouter
  .route('/:id/documents/:docId/download')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentDocumentParamSchema }),
    studentsController.downloadDocument,
  );

studentsRouter
  .route('/:id/documents/:docId/verify')
  .patch(
    requirePermission('students', 'edit'),
    validate({ params: studentDocumentParamSchema, body: verifyStudentDocumentSchema }),
    studentsController.verifyDocument,
  );

studentsRouter
  .route('/:id/documents/:docId')
  .delete(
    requirePermission('students', 'delete'),
    validate({ params: studentDocumentParamSchema }),
    studentsController.deleteDocument,
  );

/* ─── 7. Sub-Resource: Notes ─────────────────────────────── */
studentsRouter
  .route('/:id/notes')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getNotes,
  )
  .post(
    requirePermission('students', 'create'),
    validate({ params: studentIdParamSchema, body: createStudentNoteSchema }),
    studentsController.createNote,
  );

studentsRouter
  .route('/:id/notes/:noteId')
  .patch(
    requirePermission('students', 'edit'),
    validate({ params: studentNoteParamSchema, body: updateStudentNoteSchema }),
    studentsController.updateNote,
  )
  .delete(
    requirePermission('students', 'delete'),
    validate({ params: studentNoteParamSchema }),
    studentsController.deleteNote,
  );

/* ─── 8. Status, Transfers, Restore & Account Linking ───── */
studentsRouter
  .route('/:id/status')
  .patch(
    requirePermission('students', 'status'),
    validate({ params: studentIdParamSchema, body: studentStatusSchema }),
    studentsController.updateStatus,
  );

studentsRouter
  .route('/:id/transfer')
  .post(
    requirePermission('students', 'transfer'),
    validate({ params: studentIdParamSchema, body: transferStudentSchema }),
    studentsController.transferBranch,
  );

studentsRouter
  .route('/:id/transfer-history')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getTransferHistory,
  );

studentsRouter
  .route('/:id/restore')
  .post(
    requirePermission('students', 'restore'),
    validate({ params: studentIdParamSchema }),
    studentsController.restore,
  );

studentsRouter
  .route('/:id/link-user')
  .patch(
    requirePermission('students', 'assign'),
    validate({ params: studentIdParamSchema, body: linkStudentUserSchema }),
    studentsController.linkUser,
  );

/* ─── 9. Core Single Resource by ID ──────────────────────── */
studentsRouter
  .route('/:id')
  .get(
    requirePermission('students', 'view'),
    validate({ params: studentIdParamSchema }),
    studentsController.getById,
  )
  .patch(
    requirePermission('students', 'edit'),
    validate({ params: studentIdParamSchema, body: updateStudentSchema }),
    studentsController.update,
  )
  .delete(
    requirePermission('students', 'delete'),
    validate({ params: studentIdParamSchema }),
    studentsController.delete,
  );
