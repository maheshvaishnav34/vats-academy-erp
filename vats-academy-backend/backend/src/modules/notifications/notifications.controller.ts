// ============================================================
//  src/modules/notifications/notifications.controller.ts
//  HTTP controller for the Notifications module.
// ============================================================

import { Request, Response } from 'express';
import { notificationsService } from './notifications.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { buildPaginationMeta } from '../../utils/pagination';

export class NotificationsController {
  getInbox = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.getInbox(req.user!.sub, req.query as any);
    return res.json(ApiResponse.ok('Notifications fetched successfully', result.notifications, result.meta));
  });

  getUnreadCount = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.getUnreadCount(req.user!.sub);
    return res.json(ApiResponse.ok('Unread count fetched successfully', result));
  });

  markAsRead = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.markAsRead(req.params['id']!, req.user!.sub);
    return res.json(ApiResponse.ok('Notification marked as read', result));
  });

  markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.markAllAsRead(req.user!.sub);
    return res.json(ApiResponse.ok('All notifications marked as read', result));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.deleteNotification(req.params['id']!, req.user!.sub);
    return res.json(ApiResponse.ok('Notification deleted successfully', result));
  });

  getPreferences = asyncHandler(async (req: Request, res: Response) => {
    const prefs = await notificationsService.getPreferences(req.user!.sub);
    return res.json(ApiResponse.ok('Notification preferences fetched successfully', prefs));
  });

  updatePreferences = asyncHandler(async (req: Request, res: Response) => {
    const updated = await notificationsService.updatePreferences(req.user!.sub, req.body);
    return res.json(ApiResponse.ok('Notification preferences updated successfully', updated));
  });

  broadcast = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.broadcast(req.body, req.user!.sub);
    return res.status(201).json(ApiResponse.created('Broadcast notification sent successfully', result));
  });

  createTemplate = asyncHandler(async (req: Request, res: Response) => {
    const template = await notificationsService.createTemplate(req.body);
    return res.status(201).json(ApiResponse.created('Notification template created successfully', template));
  });

  getAllTemplates = asyncHandler(async (_req: Request, res: Response) => {
    const templates = await notificationsService.getAllTemplates();
    return res.json(ApiResponse.ok('Notification templates fetched successfully', templates));
  });

  updateTemplate = asyncHandler(async (req: Request, res: Response) => {
    const template = await notificationsService.updateTemplate(req.params['id']!, req.body);
    return res.json(ApiResponse.ok('Notification template updated successfully', template));
  });

  getDispatchLogs = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.getDispatchLogs(req.query as any);
    const meta = buildPaginationMeta(result.total, { page: result.page, limit: result.limit });
    return res.json(ApiResponse.ok('Notification dispatch logs fetched successfully', result.items, meta));
  });

  resendDispatchLog = asyncHandler(async (req: Request, res: Response) => {
    const result = await notificationsService.resendDispatchLog(req.params['id']!);
    return res.json(ApiResponse.ok('Notification resend triggered successfully', result));
  });
}

export const notificationsController = new NotificationsController();
