// ============================================================
//  src/modules/admissions/admissions.routes.ts
//  Express Router for Admission CRM & Application module endpoints.
// ============================================================

import { Router } from 'express';
import { admissionsController } from './admissions.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createApplicationSchema,
  updateApplicationSchema,
  reviewApplicationSchema,
  confirmAdmissionSchema,
  convertToStudentSchema,
  createApplicationDocumentSchema,
  verifyApplicationDocumentSchema,
  admissionIdParamSchema,
  admissionDocumentParamSchema,
  admissionsFilterSchema,
} from './admissions.validation';

export const admissionsRouter = Router();

// All admission routes require active authentication
admissionsRouter.use(requireAuth);

/* ─── 1. Literal Path Precedence (Must precede `/:id`) ──── */
admissionsRouter
  .route('/dashboard')
  .get(
    requirePermission('admissions', 'view'),
    admissionsController.getDashboardMetrics,
  );

/* ─── 2. Root Collection Routes ──────────────────────────── */
admissionsRouter
  .route('/')
  .get(
    requirePermission('admissions', 'view'),
    validate({ query: admissionsFilterSchema }),
    admissionsController.getAll,
  )
  .post(
    requirePermission('admissions', 'create'),
    validate({ body: createApplicationSchema }),
    admissionsController.create,
  );

/* ─── 3. Single Application Operations ───────────────────── */
admissionsRouter
  .route('/:id')
  .get(
    requirePermission('admissions', 'view'),
    validate({ params: admissionIdParamSchema }),
    admissionsController.getById,
  )
  .patch(
    requirePermission('admissions', 'edit'),
    validate({ params: admissionIdParamSchema, body: updateApplicationSchema }),
    admissionsController.update,
  )
  .delete(
    requirePermission('admissions', 'delete'),
    validate({ params: admissionIdParamSchema }),
    admissionsController.delete,
  );

/* ─── 4. Application Workflow Operations ─────────────────── */
admissionsRouter
  .route('/:id/review')
  .patch(
    requirePermission('admissions', 'approve'),
    validate({ params: admissionIdParamSchema, body: reviewApplicationSchema }),
    admissionsController.review,
  );

admissionsRouter
  .route('/:id/confirm')
  .post(
    requirePermission('admissions', 'approve'),
    validate({ params: admissionIdParamSchema, body: confirmAdmissionSchema }),
    admissionsController.confirm,
  );

admissionsRouter
  .route('/:id/convert-to-student')
  .post(
    requirePermission('admissions', 'create'),
    validate({ params: admissionIdParamSchema, body: convertToStudentSchema }),
    admissionsController.convertToStudent,
  );

/* ─── 5. Application Document Sub-Resource ───────────────── */
admissionsRouter
  .route('/:id/documents')
  .get(
    requirePermission('admissions', 'view'),
    validate({ params: admissionIdParamSchema }),
    admissionsController.getDocuments,
  )
  .post(
    requirePermission('admissions', 'edit'),
    validate({ params: admissionIdParamSchema, body: createApplicationDocumentSchema }),
    admissionsController.addDocument,
  );

admissionsRouter
  .route('/:id/documents/:documentId/verify')
  .patch(
    requirePermission('admissions', 'approve'),
    validate({ params: admissionDocumentParamSchema, body: verifyApplicationDocumentSchema }),
    admissionsController.verifyDocument,
  );

admissionsRouter
  .route('/:id/documents/:documentId')
  .delete(
    requirePermission('admissions', 'edit'),
    validate({ params: admissionDocumentParamSchema }),
    admissionsController.deleteDocument,
  );
