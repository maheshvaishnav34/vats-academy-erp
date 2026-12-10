// ============================================================
//  tests/auth.test.ts
//  Comprehensive Integration Tests for the Authentication Module.
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';

const app = createApp();
jest.setTimeout(20000);

describe('Auth Module Integration Tests', () => {
  const testUser = {
    firstName: 'Aarav',
    lastName: 'Sharma',
    email: 'aarav.sharma.test@vatsacademy.com',
    phone: '9876543210',
    password: 'Password@123',
  };

  let accessToken: string;
  let refreshToken: string;
  let userId: string;

  beforeAll(async () => {
    // Clean up test user if previously left over
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: testUser.email },
          { email: 'inactive.user.test@vatsacademy.com' },
          { email: 'reset.user.test@vatsacademy.com' },
        ],
      },
    });
  });

  afterAll(async () => {
    // Clean up all test data
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: testUser.email },
          { email: 'inactive.user.test@vatsacademy.com' },
          { email: 'reset.user.test@vatsacademy.com' },
        ],
      },
    });
    await prisma.$disconnect();
  });

  // ─── 1. REGISTRATION ─────────────────────────────────────────
  describe('POST /api/v1/auth/register', () => {
    it('should successfully register a new user and return tokens', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(testUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email);
      expect(res.body.data.user.firstName).toBe(testUser.firstName);
      expect(res.body.data.user.passwordHash).toBeUndefined(); // Never expose passwordHash!
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.body.data.tokens.refreshToken).toBeDefined();

      userId = res.body.data.user.id;
      accessToken = res.body.data.tokens.accessToken;
      refreshToken = res.body.data.tokens.refreshToken;
    });

    it('should reject duplicate email registration with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(testUser);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it('should reject registration with weak password with 422 Unprocessable', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...testUser,
          email: 'weak.pwd@vatsacademy.com',
          phone: '9876543299',
          password: 'weak',
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });
  });

  // ─── 2. LOGIN ───────────────────────────────────────────────
  describe('POST /api/v1/auth/login', () => {
    it('should successfully log in with email and password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: testUser.password,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.body.data.tokens.refreshToken).toBeDefined();
      expect(res.body.data.user.passwordHash).toBeUndefined();

      // Update tokens for subsequent tests
      accessToken = res.body.data.tokens.accessToken;
      refreshToken = res.body.data.tokens.refreshToken;
    });

    it('should successfully log in with mobile number and password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.phone,
          password: testUser.password,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email);
    });

    it('should reject login with incorrect password with 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: 'WrongPassword@999',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject login for inactive / deactivated account with 403 Forbidden', async () => {
      // Create deactivated user
      await prisma.user.create({
        data: {
          firstName: 'Inactive',
          lastName: 'User',
          email: 'inactive.user.test@vatsacademy.com',
          phone: '9876540001',
          passwordHash: '$2a$12$DUMMYHASHDUMMYHASHDUMMYHASH',
          isActive: false,
        },
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'inactive.user.test@vatsacademy.com',
          password: 'Password@123',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/deactivated/i);
    });
  });

  // ─── 3. REFRESH TOKEN & ROTATION ────────────────────────────
  describe('POST /api/v1/auth/refresh', () => {
    let newRefreshToken: string;

    it('should rotate refresh token and issue new access token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.refreshToken).not.toBe(refreshToken); // Token rotated!

      newRefreshToken = res.body.data.refreshToken;
      accessToken = res.body.data.accessToken;
    });

    it('should detect reuse of old revoked refresh token and revoke all sessions', async () => {
      // Re-using the old refresh token that was already rotated
      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/revoked/i);

      // Now even the new token should be invalidated due to replay protection
      const nextRes = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: newRefreshToken });

      expect(nextRes.status).toBe(401);
    });
  });

  // ─── 4. PROTECTED PROFILE ENDPOINTS ─────────────────────────
  describe('GET & PATCH /api/v1/auth/profile', () => {
    beforeEach(async () => {
      // Re-login to get fresh valid access token
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: testUser.password,
        });
      accessToken = res.body.data.tokens.accessToken;
      refreshToken = res.body.data.tokens.refreshToken;
    });

    it('should reject profile access without Authorization header with 401', async () => {
      const res = await request(app).get('/api/v1/auth/profile');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject profile access with invalid/malformed token with 401', async () => {
      const res = await request(app)
        .get('/api/v1/auth/profile')
        .set('Authorization', 'Bearer invalid.token.value');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fetch authenticated user profile', async () => {
      const res = await request(app)
        .get('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe(testUser.email);
      expect(res.body.data.passwordHash).toBeUndefined();
    });

    it('should update authenticated user profile details', async () => {
      const res = await request(app)
        .patch('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          firstName: 'Aarav Updated',
          lastName: 'Sharma Updated',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.firstName).toBe('Aarav Updated');
      expect(res.body.data.lastName).toBe('Sharma Updated');
    });
  });

  // ─── 5. CHANGE PASSWORD ─────────────────────────────────────
  describe('POST /api/v1/auth/change-password', () => {
    const newPassword = 'NewPassword@2026';

    it('should reject change password if current password is wrong', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: 'WrongPassword@123',
          newPassword,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/current password is incorrect/i);
    });

    it('should successfully change password and revoke previous sessions', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: testUser.password,
          newPassword,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify login with old password fails
      const oldLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: testUser.password,
        });
      expect(oldLogin.status).toBe(401);

      // Verify login with new password succeeds
      const newLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: newPassword,
        });
      expect(newLogin.status).toBe(200);

      // Update tokens
      accessToken = newLogin.body.data.tokens.accessToken;
      refreshToken = newLogin.body.data.tokens.refreshToken;
      testUser.password = newPassword;
    });
  });

  // ─── 6. FORGOT & RESET PASSWORD ──────────────────────────────
  describe('POST /api/v1/auth/forgot-password & reset-password', () => {
    let resetToken: string;

    it('should issue password reset token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: testUser.email });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.devResetToken).toBeDefined();

      resetToken = res.body.data.devResetToken;
    });

    it('should reject reset password with invalid token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'invalid_token_hex_string',
          newPassword: 'ResetPassword@2026',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully reset password using valid token', async () => {
      const resetPasswordValue = 'FinalResetPassword@123';

      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: resetPasswordValue,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify login with reset password works
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: resetPasswordValue,
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.user.email).toBe(testUser.email);

      testUser.password = resetPasswordValue;
      refreshToken = loginRes.body.data.tokens.refreshToken;
    });
  });

  // ─── 7. LOGOUT ──────────────────────────────────────────────
  describe('POST /api/v1/auth/logout', () => {
    it('should revoke refresh token on logout', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Refreshing with logged out token should fail
      const refreshRes = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken });

      expect(refreshRes.status).toBe(401);
    });
  });
});
