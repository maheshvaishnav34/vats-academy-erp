// ============================================================
//  src/modules/auth/auth.controller.ts
//  HTTP controllers for the Authentication module.
// ============================================================

import { Request, Response } from 'express';
import { authService } from './auth.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';

export const authController = {
  /**
   * Register a new user account.
   * POST /api/v1/auth/register
   */
  register: asyncHandler(async (req: Request, res: Response) => {
    const metadata = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    };

    const result = await authService.register(req.body, metadata);
    res.status(201).json(ApiResponse.created('User registration successful', result));
  }),

  /**
   * Log in using email or mobile number and password.
   * POST /api/v1/auth/login
   */
  login: asyncHandler(async (req: Request, res: Response) => {
    const metadata = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    };

    const result = await authService.login(req.body, metadata);
    res.json(ApiResponse.ok('Login successful', result));
  }),

  /**
   * Refresh access token using a refresh token (with rotation).
   * POST /api/v1/auth/refresh
   */
  refresh: asyncHandler(async (req: Request, res: Response) => {
    const metadata = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    };

    const result = await authService.refreshToken(req.body.refreshToken, metadata);
    res.json(ApiResponse.ok('Token refreshed successfully', result));
  }),

  /**
   * Revoke current session refresh token.
   * POST /api/v1/auth/logout
   */
  logout: asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.body?.refreshToken;
    const userId = req.user?.sub;

    await authService.logout(refreshToken, userId);
    res.json(ApiResponse.ok('Logged out successfully', null));
  }),

  /**
   * Request password reset token / email.
   * POST /api/v1/auth/forgot-password
   */
  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.forgotPassword(req.body);
    res.json(ApiResponse.ok(result.message, result));
  }),

  /**
   * Reset password using token.
   * POST /api/v1/auth/reset-password
   */
  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.resetPassword(req.body);
    res.json(ApiResponse.ok(result.message, null));
  }),

  /**
   * Change password for authenticated user.
   * POST /api/v1/auth/change-password
   */
  changePassword: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();

    const result = await authService.changePassword(req.user.sub, req.body);
    res.json(ApiResponse.ok(result.message, null));
  }),

  /**
   * Get current authenticated user profile.
   * GET /api/v1/auth/profile
   */
  getProfile: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();

    const profile = await authService.getProfile(req.user.sub);
    res.json(ApiResponse.ok('User profile fetched successfully', profile));
  }),

  /**
   * Update profile information for authenticated user.
   * PATCH /api/v1/auth/profile
   */
  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();

    const updatedProfile = await authService.updateProfile(req.user.sub, req.body);
    res.json(ApiResponse.ok('Profile updated successfully', updatedProfile));
  }),
};
