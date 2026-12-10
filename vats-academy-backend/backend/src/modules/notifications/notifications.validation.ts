// ============================================================
//  src/modules/notifications/notifications.validation.ts
//  Validation schemas for the Notifications module.
// ============================================================

import { z } from 'zod';

export const sendNotificationSchema = z.object({
  recipientId: z.string().min(1, 'Recipient ID is required'),
  recipientEmail: z.string().email().optional(),
  recipientPhone: z.string().optional(),
  title: z.string().min(2, 'Title must be at least 2 characters').max(255),
  body: z.string().min(2, 'Body must be at least 2 characters'),
  htmlBody: z.string().optional(),
  channel: z.enum(['in_app', 'email', 'sms', 'whatsapp']).optional().default('in_app'),
  category: z.enum(['transactional', 'alert', 'reminder', 'promotional']).optional().default('transactional'),
  data: z.record(z.unknown()).optional(),
  branchId: z.string().optional(),
  idempotencyKey: z.string().max(255).optional(),
});

export const broadcastNotificationSchema = z.object({
  title: z.string().min(2).max(255),
  body: z.string().min(2),
  branchId: z.string().optional(),
  roleSlug: z.string().optional(),
  channel: z.enum(['in_app', 'email', 'sms', 'whatsapp']).optional().default('in_app'),
  category: z.enum(['transactional', 'alert', 'reminder', 'promotional']).optional().default('transactional'),
});

export const updatePreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  whatsappEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
});

export const createTemplateSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters').max(100),
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  channel: z.enum(['in_app', 'email', 'sms', 'whatsapp']),
  subject: z.string().max(255).optional(),
  body: z.string().min(2, 'Body is required'),
  htmlBody: z.string().optional(),
  branchId: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const updateTemplateSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  channel: z.enum(['in_app', 'email', 'sms', 'whatsapp']).optional(),
  subject: z.string().max(255).optional(),
  body: z.string().min(2).optional(),
  htmlBody: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const notificationFilterSchema = z.object({
  isRead: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  channel: z.string().optional(),
  category: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const notificationIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
