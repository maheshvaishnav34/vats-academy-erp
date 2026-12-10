// ============================================================
//  src/modules/public/public.controller.ts
//  Controller endpoints for Public Portal, CMS, Comparisons,
//  Lead Capture, AI Recommendations & Live Admission Tracking
// ============================================================

import { Request, Response } from 'express';
import { publicService } from './public.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';

export class PublicController {
  getHomeData = asyncHandler(async (_req: Request, res: Response) => {
    const data = await publicService.getHomeData();
    return res.json(ApiResponse.ok('Public home data retrieved successfully', data));
  });

  getCourses = asyncHandler(async (req: Request, res: Response) => {
    const data = await publicService.getCourses(req.query as any);
    return res.json(ApiResponse.ok('Courses retrieved successfully', data));
  });

  getCourseByIdOrCode = asyncHandler(async (req: Request, res: Response) => {
    const data = await publicService.getCourseByIdOrCode(req.params['idOrCode']!);
    return res.json(ApiResponse.ok('Course details retrieved successfully', data));
  });

  getColleges = asyncHandler(async (req: Request, res: Response) => {
    const data = await publicService.getColleges(req.query as any);
    return res.json(ApiResponse.ok('Colleges retrieved successfully', data));
  });

  getCollegeById = asyncHandler(async (req: Request, res: Response) => {
    const data = await publicService.getCollegeById(req.params['id']!);
    return res.json(ApiResponse.ok('College details retrieved successfully', data));
  });

  compareCourses = asyncHandler(async (req: Request, res: Response) => {
    const ids = req.query['ids'] ? (req.query['ids'] as string).split(',') : [];
    const data = await publicService.compareCourses(ids);
    return res.json(ApiResponse.ok('Courses comparison matrix retrieved successfully', data));
  });

  compareColleges = asyncHandler(async (req: Request, res: Response) => {
    const ids = req.query['ids'] ? (req.query['ids'] as string).split(',') : [];
    const data = await publicService.compareColleges(ids);
    return res.json(ApiResponse.ok('Colleges comparison matrix retrieved successfully', data));
  });

  createEnquiry = asyncHandler(async (req: Request, res: Response) => {
    const result = await publicService.createPublicEnquiry(req.body);
    return res.status(201).json(ApiResponse.created('Enquiry submitted successfully', result));
  });

  createCounsellingBooking = asyncHandler(async (req: Request, res: Response) => {
    const result = await publicService.createCounsellingBooking(req.body);
    return res.status(201).json(ApiResponse.created('Counselling booking confirmed', result));
  });

  createCallbackRequest = asyncHandler(async (req: Request, res: Response) => {
    const result = await publicService.createCallbackRequest(req.body);
    return res.status(201).json(ApiResponse.created('Callback requested successfully', result));
  });

  trackAdmission = asyncHandler(async (req: Request, res: Response) => {
    const appNo = (req.query['appNo'] || req.query['phone'] || req.params['appNo']) as string;
    if (!appNo) {
      throw ApiError.badRequest('Application number or registered phone is required');
    }
    const result = await publicService.trackAdmission(appNo);
    return res.json(ApiResponse.ok('Admission tracking status retrieved successfully', result));
  });

  evaluateRecommendationQuiz = asyncHandler(async (req: Request, res: Response) => {
    const result = await publicService.evaluateRecommendationQuiz(req.body);
    return res.json(ApiResponse.ok('AI recommendations evaluated successfully', result));
  });

  getBlogs = asyncHandler(async (req: Request, res: Response) => {
    const data = await publicService.getBlogs(req.query as any);
    return res.json(ApiResponse.ok('Blogs retrieved successfully', data));
  });

  getFaqs = asyncHandler(async (_req: Request, res: Response) => {
    const data = await publicService.getFaqs();
    return res.json(ApiResponse.ok('FAQs retrieved successfully', data));
  });

  getBranches = asyncHandler(async (_req: Request, res: Response) => {
    const data = await publicService.getBranches();
    return res.json(ApiResponse.ok('Branches retrieved successfully', data));
  });

  getSitemap = asyncHandler(async (_req: Request, res: Response) => {
    const courses = await publicService.getCourses();
    const colleges = await publicService.getColleges();

    const baseUrl = 'http://localhost:3000';
    const staticUrls = [
      '',
      '/courses',
      '/colleges',
      '/compare',
      '/track',
      '/career-quiz',
      '/about',
      '/counselling',
      '/contact',
      '/blogs',
      '/faqs',
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    for (const path of staticUrls) {
      xml += `  <url><loc>${baseUrl}${path}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
    }
    for (const c of courses) {
      xml += `  <url><loc>${baseUrl}/courses/${c.id}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
    }
    for (const col of colleges) {
      xml += `  <url><loc>${baseUrl}/colleges/${col.id}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
    }

    xml += `</urlset>`;

    res.header('Content-Type', 'application/xml');
    return res.send(xml);
  });
}

export const publicController = new PublicController();
