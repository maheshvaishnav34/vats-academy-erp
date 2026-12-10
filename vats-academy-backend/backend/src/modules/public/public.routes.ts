// ============================================================
//  src/modules/public/public.routes.ts
//  Public routing definition (No Bearer token required)
// ============================================================

import { Router } from 'express';
import { publicController } from './public.controller';

export const publicRouter = Router();

// CMS & Home
publicRouter.get('/home', publicController.getHomeData);
publicRouter.get('/branches', publicController.getBranches);
publicRouter.get('/blogs', publicController.getBlogs);
publicRouter.get('/faqs', publicController.getFaqs);
publicRouter.get('/sitemap.xml', publicController.getSitemap);

// Course Catalog
publicRouter.get('/courses', publicController.getCourses);
publicRouter.get('/courses/:idOrCode', publicController.getCourseByIdOrCode);

// College Catalog
publicRouter.get('/colleges', publicController.getColleges);
publicRouter.get('/colleges/:id', publicController.getCollegeById);

// Comparison Matrix
publicRouter.get('/compare/courses', publicController.compareCourses);
publicRouter.get('/compare/colleges', publicController.compareColleges);

// Lead Captures
publicRouter.post('/enquiries', publicController.createEnquiry);
publicRouter.post('/counselling-booking', publicController.createCounsellingBooking);
publicRouter.post('/callback-request', publicController.createCallbackRequest);

// Live Admission Tracking
publicRouter.get('/track-admission', publicController.trackAdmission);

// AI Recommendation Quiz
publicRouter.post('/recommendations/quiz', publicController.evaluateRecommendationQuiz);
