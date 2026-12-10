// ============================================================
//  src/modules/leads/leads.routes.ts
//  Express Router for Lead Management module endpoints.
// ============================================================

import { Router } from 'express';
import { leadsController } from './leads.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createLeadSchema,
  updateLeadSchema,
  assignLeadSchema,
  createFollowUpSchema,
  completeFollowUpSchema,
  createCounsellingSessionSchema,
  leadIdParamSchema,
  leadFollowUpParamSchema,
  leadsFilterSchema,
} from './leads.validation';

export const leadsRouter = Router();

// All lead routes require active authentication
leadsRouter.use(requireAuth);

/* ─── 1. Root Collection Routes ──────────────────────────── */
leadsRouter
  .route('/')
  .get(
    requirePermission('leads', 'view'),
    validate({ query: leadsFilterSchema }),
    leadsController.getAll,
  )
  .post(
    requirePermission('leads', 'create'),
    validate({ body: createLeadSchema }),
    leadsController.create,
  );

/* ─── 2. Single Lead Operations ──────────────────────────── */
leadsRouter
  .route('/:id')
  .get(
    requirePermission('leads', 'view'),
    validate({ params: leadIdParamSchema }),
    leadsController.getById,
  )
  .patch(
    requirePermission('leads', 'edit'),
    validate({ params: leadIdParamSchema, body: updateLeadSchema }),
    leadsController.update,
  )
  .delete(
    requirePermission('leads', 'delete'),
    validate({ params: leadIdParamSchema }),
    leadsController.delete,
  );

/* ─── 3. Lead Assignment Sub-Resource ────────────────────── */
leadsRouter
  .route('/:id/assign')
  .post(
    requirePermission('leads', 'assign'),
    validate({ params: leadIdParamSchema, body: assignLeadSchema }),
    leadsController.assign,
  );

leadsRouter
  .route('/:id/assignments')
  .get(
    requirePermission('leads', 'view'),
    validate({ params: leadIdParamSchema }),
    leadsController.getAssignments,
  );

/* ─── 4. Lead Follow-Up Sub-Resource ─────────────────────── */
leadsRouter
  .route('/:id/follow-ups')
  .get(
    requirePermission('leads', 'view'),
    validate({ params: leadIdParamSchema }),
    leadsController.getFollowUps,
  )
  .post(
    requirePermission('leads', 'edit'),
    validate({ params: leadIdParamSchema, body: createFollowUpSchema }),
    leadsController.scheduleFollowUp,
  );

leadsRouter
  .route('/:id/follow-ups/:followUpId/complete')
  .patch(
    requirePermission('leads', 'edit'),
    validate({ params: leadFollowUpParamSchema, body: completeFollowUpSchema }),
    leadsController.completeFollowUp,
  );

/* ─── 5. Counselling Session Sub-Resource ─────────────────── */
leadsRouter
  .route('/:id/counselling')
  .get(
    requirePermission('counselling', 'view'),
    validate({ params: leadIdParamSchema }),
    leadsController.getCounsellingSessions,
  )
  .post(
    requirePermission('counselling', 'create'),
    validate({ params: leadIdParamSchema, body: createCounsellingSessionSchema }),
    leadsController.recordCounsellingSession,
  );
