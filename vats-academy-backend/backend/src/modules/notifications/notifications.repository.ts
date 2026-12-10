// ============================================================
//  src/modules/notifications/notifications.repository.ts
//  Database repository for the Notifications module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import {
  SendNotificationDto,
  NotificationFilter,
  CreateTemplateDto,
  UpdateTemplateDto,
  UpdatePreferencesDto,
} from './notifications.types';

export class NotificationsRepository {
  // ─── User Notifications ───────────────────────────────────
  async create(data: SendNotificationDto) {
    return prisma.notification.create({
      data: {
        userId: data.recipientId,
        branchId: data.branchId,
        title: data.title,
        body: data.body,
        channel: data.channel ?? 'in_app',
        category: data.category ?? 'transactional',
        data: data.data ? (data.data as Prisma.InputJsonValue) : undefined,
      },
    });
  }

  async findManyByUserId(userId: string, filter: NotificationFilter) {
    const where: Prisma.NotificationWhereInput = {
      userId,
    };

    if (filter.isRead !== undefined) {
      where.isRead = filter.isRead;
    }

    if (filter.channel) {
      where.channel = filter.channel;
    }

    if (filter.category) {
      where.category = filter.category;
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search } },
        { body: { contains: filter.search } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, notifications] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, notifications };
  }

  async countUnread(userId: string): Promise<number> {
    return prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });
  }

  async markAsRead(id: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  async delete(id: string, userId: string) {
    return prisma.notification.deleteMany({
      where: { id, userId },
    });
  }

  // ─── Preferences ──────────────────────────────────────────
  async getPreferences(userId: string) {
    return prisma.notificationPreference.findUnique({
      where: { userId },
    });
  }

  async upsertPreferences(userId: string, data: UpdatePreferencesDto) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        emailEnabled: data.emailEnabled ?? true,
        smsEnabled: data.smsEnabled ?? true,
        whatsappEnabled: data.whatsappEnabled ?? true,
        inAppEnabled: data.inAppEnabled ?? true,
      },
    });
  }

  // ─── Templates ────────────────────────────────────────────
  async createTemplate(data: CreateTemplateDto) {
    return prisma.notificationTemplate.create({
      data: {
        code: data.code.toUpperCase(),
        name: data.name,
        channel: data.channel,
        subject: data.subject,
        body: data.body,
        htmlBody: data.htmlBody,
        branchId: data.branchId,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findTemplateByCode(code: string, branchId?: string) {
    // Check for branch-specific override first, then fall back to global
    if (branchId) {
      const branchTpl = await prisma.notificationTemplate.findFirst({
        where: { code: code.toUpperCase(), branchId, isActive: true },
      });
      if (branchTpl) return branchTpl;
    }

    return prisma.notificationTemplate.findFirst({
      where: { code: code.toUpperCase(), branchId: null, isActive: true },
    });
  }

  async findAllTemplates() {
    return prisma.notificationTemplate.findMany({
      orderBy: { code: 'asc' },
      include: { branch: { select: { id: true, name: true, code: true } } },
    });
  }

  async updateTemplate(id: string, data: UpdateTemplateDto) {
    return prisma.notificationTemplate.update({
      where: { id },
      data: {
        ...data,
        version: { increment: 1 },
      },
    });
  }

  // ─── Dispatch Logs ────────────────────────────────────────
  async findDispatchLog(idempotencyKey: string) {
    return prisma.notificationDispatchLog.findUnique({
      where: { idempotencyKey },
    });
  }

  async createDispatchLog(data: {
    idempotencyKey?: string;
    recipientId?: string;
    recipientEmail?: string;
    recipientPhone?: string;
    channel: string;
    event: string;
    status: string;
    errorReason?: string;
    branchId?: string;
    messageId?: string;
    metadata?: any;
  }) {
    return prisma.notificationDispatchLog.create({
      data: {
        ...data,
        deliveredAt: data.status === 'sent' || data.status === 'delivered' ? new Date() : null,
      },
    });
  }

  async findDispatchLogs(query: { page?: number; limit?: number; channel?: string; status?: string; branchId?: string; search?: string }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.channel) where.channel = query.channel;
    if (query.status) where.status = query.status;
    if (query.branchId) where.branchId = query.branchId;
    if (query.search) {
      where.OR = [
        { recipientPhone: { contains: query.search } },
        { recipientEmail: { contains: query.search } },
        { event: { contains: query.search } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.notificationDispatchLog.count({ where }),
      prisma.notificationDispatchLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { branch: { select: { id: true, name: true, code: true } } },
      }),
    ]);

    return { total, items, page, limit, totalPages: Math.ceil(total / limit) };
  }
}

export const notificationsRepository = new NotificationsRepository();
