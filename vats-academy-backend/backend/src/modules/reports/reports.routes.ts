// ============================================================
//  src/modules/reports/reports.routes.ts
//  Router for Centralized Reporting.
// ============================================================

import { Router } from 'express';
import { reportsController } from './reports.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  studentReportFilterSchema,
  admissionReportFilterSchema,
  financeReportFilterSchema,
  operationsReportFilterSchema,
  createExportJobSchema,
  reportJobIdParamSchema,
} from './reports.validation';

export const reportsRouter = Router();

reportsRouter.use(requireAuth);

// ─── Students ─────────────────────────────────────────────
reportsRouter.get(
  '/students',
  requirePermission('reports', 'view'),
  validate({ query: studentReportFilterSchema }),
  reportsController.getStudentReport,
);

reportsRouter.get(
  '/students/export',
  requirePermission('reports', 'export'),
  validate({ query: studentReportFilterSchema }),
  reportsController.exportStudentsCsv,
);

// ─── Admissions ───────────────────────────────────────────
reportsRouter.get(
  '/admissions',
  requirePermission('reports', 'view'),
  validate({ query: admissionReportFilterSchema }),
  reportsController.getAdmissionReport,
);

reportsRouter.get(
  '/admissions/export',
  requirePermission('reports', 'export'),
  validate({ query: admissionReportFilterSchema }),
  reportsController.exportAdmissionsCsv,
);

// ─── Finances ─────────────────────────────────────────────
reportsRouter.get(
  '/finances',
  requirePermission('reports', 'view'),
  validate({ query: financeReportFilterSchema }),
  reportsController.getFinanceReport,
);

reportsRouter.get(
  '/finances/export',
  requirePermission('reports', 'export'),
  validate({ query: financeReportFilterSchema }),
  reportsController.exportFinancesCsv,
);

// ─── Operations ───────────────────────────────────────────
reportsRouter.get(
  '/operations',
  requirePermission('reports', 'view'),
  validate({ query: operationsReportFilterSchema }),
  reportsController.getOperationsReport,
);

// ─── Export Jobs ──────────────────────────────────────────
reportsRouter.post(
  '/export-jobs',
  requirePermission('reports', 'export'),
  validate({ body: createExportJobSchema }),
  reportsController.createExportJob,
);

reportsRouter.get(
  '/export-jobs/:id',
  requirePermission('reports', 'view'),
  validate({ params: reportJobIdParamSchema }),
  reportsController.getExportJob,
);

reportsRouter.get(
  '/export-jobs/:id/download',
  requirePermission('reports', 'export'),
  validate({ params: reportJobIdParamSchema }),
  reportsController.downloadExportJob,
);
