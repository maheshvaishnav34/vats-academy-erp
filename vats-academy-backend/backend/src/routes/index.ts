// ============================================================
//  src/routes/index.ts
//  Master router — mounts all feature module routers.
//  Every new module must be registered here.
// ============================================================

import { Router, Request, Response } from 'express';

// ── Modules (uncomment as each module is implemented) ──────
import { authRouter } from '../modules/auth';
import { usersRouter } from '../modules/users';
import { rolesRouter } from '../modules/roles';
import { permissionsRouter } from '../modules/permissions';
import { branchesRouter } from '../modules/branches';
import { studentsRouter } from '../modules/students';
import { universitiesRouter } from '../modules/universities';
import { collegesRouter } from '../modules/colleges';
import { coursesRouter } from '../modules/courses';
import { academicSessionsRouter } from '../modules/academic-sessions';
import { intakesRouter } from '../modules/intakes';
import { leadsRouter } from '../modules/leads';
import { admissionsRouter } from '../modules/admissions';
import { feeStructuresRouter } from '../modules/fee-structures';
import { scholarshipsRouter } from '../modules/scholarships';
import { feesRouter } from '../modules/fees';
import { invoicesRouter } from '../modules/invoices';
import { paymentsRouter } from '../modules/payments';
import { receiptsRouter } from '../modules/receipts';
import { refundsRouter } from '../modules/refunds';
import { notificationsRouter } from '../modules/notifications';
import { reportsRouter } from '../modules/reports';
import { dashboardRouter } from '../modules/dashboard';
import { publicRouter } from '../modules/public';
import { integrationsRouter } from '../modules/integrations';
import { documentsRouter } from '../modules/documents';
import { comparisonsRouter } from '../modules/comparisons';
import { recommendationsRouter } from '../modules/recommendations';
import { cmsRouter } from '../modules/cms';
import { blogsRouter } from '../modules/blogs';
import { faqsRouter } from '../modules/faqs';
import { auditLogsRouter } from '../modules/audit-logs';

export const apiRouter = Router();

/* ─── Health check ───────────────────────────────────── */
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'OK',
    service: 'Vats Academy API',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env['NODE_ENV'] ?? 'unknown',
  });
});

/* ─── Mount module routers ───────────────────────────── */
apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/roles', rolesRouter);
apiRouter.use('/permissions', permissionsRouter);
apiRouter.use('/branches', branchesRouter);
apiRouter.use('/students', studentsRouter);
apiRouter.use('/universities', universitiesRouter);
apiRouter.use('/colleges', collegesRouter);
apiRouter.use('/courses', coursesRouter);
apiRouter.use('/academic-sessions', academicSessionsRouter);
apiRouter.use('/intakes', intakesRouter);
apiRouter.use('/leads', leadsRouter);
apiRouter.use('/admissions', admissionsRouter);
apiRouter.use('/fee-structures', feeStructuresRouter);
apiRouter.use('/scholarships', scholarshipsRouter);
apiRouter.use('/fees', feesRouter);
apiRouter.use('/invoices', invoicesRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/receipts', receiptsRouter);
apiRouter.use('/refunds', refundsRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/public', publicRouter);
apiRouter.use('/integrations', integrationsRouter);
apiRouter.use('/documents', documentsRouter);
apiRouter.use('/comparisons', comparisonsRouter);
apiRouter.use('/recommendations', recommendationsRouter);
apiRouter.use('/cms', cmsRouter);
apiRouter.use('/blogs', blogsRouter);
apiRouter.use('/faqs', faqsRouter);
apiRouter.use('/audit-logs', auditLogsRouter);
