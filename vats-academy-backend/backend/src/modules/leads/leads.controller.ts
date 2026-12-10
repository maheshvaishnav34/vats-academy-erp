// ============================================================
//  src/modules/leads/leads.controller.ts
//  HTTP controllers for Lead Management endpoints.
// ============================================================

import { Request, Response } from 'express';
import { leadsService } from './leads.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';

export class LeadsController {
  getAll = asyncHandler(async (req: Request, res: Response) => {
    const { leads, meta } = await leadsService.getAll(req.query as any, req.user!.sub);
    return res.json(ApiResponse.ok('Leads retrieved successfully', leads, meta));
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const lead = await leadsService.getById(req.params['id']!, req.user!.sub);
    return res.json(ApiResponse.ok('Lead retrieved successfully', lead));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const lead = await leadsService.create(
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.status(201).json(ApiResponse.created('Lead created successfully', lead));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const lead = await leadsService.update(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(ApiResponse.ok('Lead updated successfully', lead));
  });

  assign = asyncHandler(async (req: Request, res: Response) => {
    const lead = await leadsService.assign(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(ApiResponse.ok('Lead assigned successfully', lead));
  });

  getAssignments = asyncHandler(async (req: Request, res: Response) => {
    const assignments = await leadsService.getAssignments(req.params['id']!, req.user!.sub);
    return res.json(ApiResponse.ok('Lead assignments retrieved successfully', assignments));
  });

  scheduleFollowUp = asyncHandler(async (req: Request, res: Response) => {
    const followUp = await leadsService.scheduleFollowUp(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.status(201).json(ApiResponse.created('Follow-up scheduled successfully', followUp));
  });

  completeFollowUp = asyncHandler(async (req: Request, res: Response) => {
    const followUp = await leadsService.completeFollowUp(
      req.params['id']!,
      req.params['followUpId']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(ApiResponse.ok('Follow-up completed successfully', followUp));
  });

  getFollowUps = asyncHandler(async (req: Request, res: Response) => {
    const followUps = await leadsService.getFollowUps(req.params['id']!, req.user!.sub);
    return res.json(ApiResponse.ok('Lead follow-ups retrieved successfully', followUps));
  });

  recordCounsellingSession = asyncHandler(async (req: Request, res: Response) => {
    const session = await leadsService.recordCounsellingSession(
      req.params['id']!,
      req.body,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.status(201).json(
      ApiResponse.created('Counselling session recorded successfully', session),
    );
  });

  getCounsellingSessions = asyncHandler(async (req: Request, res: Response) => {
    const sessions = await leadsService.getCounsellingSessions(req.params['id']!, req.user!.sub);
    return res.json(ApiResponse.ok('Counselling sessions retrieved successfully', sessions));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const deleted = await leadsService.delete(
      req.params['id']!,
      req.user!.sub,
      req.ip,
      req.headers['user-agent'],
    );
    return res.json(ApiResponse.ok('Lead deleted successfully', deleted));
  });
}

export const leadsController = new LeadsController();
