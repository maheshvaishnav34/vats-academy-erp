// ============================================================
//  src/modules/notifications/notifications.routes.ts
//  Router for the Notifications module.
// ============================================================

import { Router } from 'express';
import { notificationsController } from './notifications.controller';
import { requireAuth } from '../auth/auth.middleware';
import { requirePermission } from '../../middlewares/rbac.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  broadcastNotificationSchema,
  updatePreferencesSchema,
  createTemplateSchema,
  updateTemplateSchema,
  notificationFilterSchema,
  notificationIdParamSchema,
} from './notifications.validation';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

// ─── User Inbox & Read Status (All Authenticated Users) ────
notificationsRouter.get(
  '/',
  validate({ query: notificationFilterSchema }),
  notificationsController.getInbox,
);

notificationsRouter.get(
  '/unread-count',
  notificationsController.getUnreadCount,
);

notificationsRouter.patch(
  '/mark-all-read',
  notificationsController.markAllAsRead,
);

notificationsRouter.patch(
  '/:id/read',
  validate({ params: notificationIdParamSchema }),
  notificationsController.markAsRead,
);

notificationsRouter.delete(
  '/:id',
  validate({ params: notificationIdParamSchema }),
  notificationsController.delete,
);

// ─── Preferences ──────────────────────────────────────────
notificationsRouter.get(
  '/user/preferences',
  notificationsController.getPreferences,
);

notificationsRouter.patch(
  '/user/preferences',
  validate({ body: updatePreferencesSchema }),
  notificationsController.updatePreferences,
);

// ─── Broadcast Notifications (Administrative) ─────────────
notificationsRouter.post(
  '/broadcast',
  requirePermission('notifications', 'create'),
  validate({ body: broadcastNotificationSchema }),
  notificationsController.broadcast,
);

// ─── Templates Management ─────────────────────────────────
notificationsRouter.get(
  '/admin/templates',
  requirePermission('notifications', 'view'),
  notificationsController.getAllTemplates,
);

notificationsRouter.post(
  '/admin/templates',
  requirePermission('notifications', 'create'),
  validate({ body: createTemplateSchema }),
  notificationsController.createTemplate,
);

notificationsRouter.patch(
  '/admin/templates/:id',
  requirePermission('notifications', 'create'),
  validate({ params: notificationIdParamSchema, body: updateTemplateSchema }),
  notificationsController.updateTemplate,
);

// ─── Dispatch Logs & Resend (Administrative) ──────────────
notificationsRouter.get(
  '/admin/logs',
  requirePermission('notifications', 'view'),
  notificationsController.getDispatchLogs,
);

notificationsRouter.post(
  '/admin/logs/:id/resend',
  requirePermission('notifications', 'create'),
  notificationsController.resendDispatchLog,
);
