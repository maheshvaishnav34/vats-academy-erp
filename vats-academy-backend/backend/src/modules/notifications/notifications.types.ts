// ============================================================
//  src/modules/notifications/notifications.types.ts
//  Types and interfaces for the Notifications module.
// ============================================================

export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'whatsapp';
export type NotificationCategory = 'transactional' | 'alert' | 'reminder' | 'promotional';

export interface SendNotificationDto {
  recipientId: string;
  recipientEmail?: string;
  recipientPhone?: string;
  title: string;
  body: string;
  htmlBody?: string;
  channel?: NotificationChannel;
  category?: NotificationCategory;
  data?: Record<string, unknown>;
  branchId?: string;
  idempotencyKey?: string;
}

export interface BroadcastNotificationDto {
  title: string;
  body: string;
  branchId?: string;
  roleSlug?: string;
  channel?: NotificationChannel;
  category?: NotificationCategory;
}

export interface UpdatePreferencesDto {
  emailEnabled?: boolean;
  smsEnabled?: boolean;
  whatsappEnabled?: boolean;
  inAppEnabled?: boolean;
}

export interface CreateTemplateDto {
  code: string;
  name: string;
  channel: string;
  subject?: string;
  body: string;
  htmlBody?: string;
  branchId?: string;
  isActive?: boolean;
}

export interface UpdateTemplateDto {
  name?: string;
  channel?: string;
  subject?: string;
  body?: string;
  htmlBody?: string;
  isActive?: boolean;
}

export interface NotificationFilter {
  isRead?: boolean;
  channel?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}
