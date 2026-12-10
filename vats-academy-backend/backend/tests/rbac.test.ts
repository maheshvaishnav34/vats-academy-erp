// ============================================================
//  tests/rbac.test.ts
//  Comprehensive Integration Tests for Role-Based Access Control (RBAC).
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

const app = createApp();

describe('RBAC Module Integration Tests', () => {
  let superAdminToken: string;
  let counsellorToken: string;
  let accountantToken: string;
  let studentToken: string;

  let hqBranchId: string;
  let jaipurBranchId: string;

  let counsellorUserId: string;
  let customRoleId: string;
  let customRoleSlug: string;

  beforeAll(async () => {
    // 1. Get HQ branch
    const hq = await prisma.branch.findUnique({ where: { code: 'HQ' } });
    hqBranchId = hq!.id;

    // 2. Create a second branch for cross-branch testing
    const jaipurBranch = await prisma.branch.upsert({
      where: { code: 'JAI-01' },
      update: {},
      create: {
        name: 'Vats Academy – Jaipur Branch',
        code: 'JAI-01',
        city: 'Jaipur',
        state: 'Rajasthan',
        email: 'jaipur@vatsacademy.com',
      },
    });
    jaipurBranchId = jaipurBranch.id;

    // 3. Login as Super Admin
    const superAdminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        identifier: 'admin@vatsacademy.com',
        password: 'Admin@123!',
      });
    superAdminToken = superAdminRes.body.data.tokens.accessToken;

    // 4. Create Counsellor test user
    const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });
    const pwdHash = await bcrypt.hash('Test@1234', 10);

    const counsellorUser = await prisma.user.upsert({
      where: { email: 'counsellor.test@vatsacademy.com' },
      update: { roleId: counsellorRole!.id, branchId: hqBranchId },
      create: {
        firstName: 'Test',
        lastName: 'Counsellor',
        email: 'counsellor.test@vatsacademy.com',
        phone: '9870000001',
        passwordHash: pwdHash,
        roleId: counsellorRole!.id,
        branchId: hqBranchId,
        isActive: true,
      },
    });
    counsellorUserId = counsellorUser.id;

    const counsellorRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        identifier: 'counsellor.test@vatsacademy.com',
        password: 'Test@1234',
      });
    counsellorToken = counsellorRes.body.data.tokens.accessToken;

    // 5. Create Accountant test user
    const accountantRole = await prisma.role.findUnique({ where: { slug: 'accountant' } });
    await prisma.user.upsert({
      where: { email: 'accountant.test@vatsacademy.com' },
      update: { roleId: accountantRole!.id, branchId: hqBranchId },
      create: {
        firstName: 'Test',
        lastName: 'Accountant',
        email: 'accountant.test@vatsacademy.com',
        phone: '9870000002',
        passwordHash: pwdHash,
        roleId: accountantRole!.id,
        branchId: hqBranchId,
        isActive: true,
      },
    });

    const accountantRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        identifier: 'accountant.test@vatsacademy.com',
        password: 'Test@1234',
      });
    accountantToken = accountantRes.body.data.tokens.accessToken;

    // 6. Create Student test user
    const studentRole = await prisma.role.findUnique({ where: { slug: 'student' } });
    await prisma.user.upsert({
      where: { email: 'student.test@vatsacademy.com' },
      update: { roleId: studentRole!.id, branchId: hqBranchId },
      create: {
        firstName: 'Test',
        lastName: 'Student',
        email: 'student.test@vatsacademy.com',
        phone: '9870000003',
        passwordHash: pwdHash,
        roleId: studentRole!.id,
        branchId: hqBranchId,
        isActive: true,
      },
    });

    const studentRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        identifier: 'student.test@vatsacademy.com',
        password: 'Test@1234',
      });
    studentToken = studentRes.body.data.tokens.accessToken;
  });

  afterAll(async () => {
    // Clean up created test roles and users
    if (customRoleId) {
      await prisma.rolePermission.deleteMany({ where: { roleId: customRoleId } });
      await prisma.role.deleteMany({ where: { id: customRoleId } });
    }
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            'counsellor.test@vatsacademy.com',
            'accountant.test@vatsacademy.com',
            'student.test@vatsacademy.com',
          ],
        },
      },
    });
    await prisma.branch.deleteMany({ where: { code: 'JAI-01' } });
    await prisma.$disconnect();
  });

  // ─── 1. ROLE LISTING & ACCESS CONTROL ─────────────────────────
  describe('Role & Permission Access Restrictions', () => {
    it('Super Admin can view all roles', async () => {
      const res = await request(app)
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(8);
    });

    it('Counsellor is denied access to view roles (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/missing required permission/i);
    });

    it('Accountant is denied access to view roles (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Student is denied access to view permissions (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/permissions')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Unauthenticated requests are denied with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/roles');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // ─── 2. DYNAMIC ROLE MANAGEMENT (PART 1) ──────────────────────
  describe('Dynamic Role CRUD', () => {
    it('Super Admin can create a new custom role', async () => {
      const res = await request(app)
        .post('/api/v1/roles')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Academic Coordinator',
          slug: 'academic_coordinator',
          description: 'Coordinates course schedules and faculty',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Academic Coordinator');
      expect(res.body.data.slug).toBe('academic_coordinator');

      customRoleId = res.body.data.id;
      customRoleSlug = res.body.data.slug;
    });

    it('Super Admin can update role metadata', async () => {
      const res = await request(app)
        .patch(`/api/v1/roles/${customRoleId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          description: 'Updated description for academic coordinator',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.description).toBe('Updated description for academic coordinator');
    });

    it('Prevents deactivating the Super Admin role', async () => {
      const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });

      const res = await request(app)
        .patch(`/api/v1/roles/${superAdminRole!.id}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/cannot be deactivated/i);
    });

    it('Prevents deleting system roles (e.g. Super Admin)', async () => {
      const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });

      const res = await request(app)
        .delete(`/api/v1/roles/${superAdminRole!.id}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/protected and cannot be deleted/i);
    });
  });

  // ─── 3. PERMISSION ASSIGNMENT & ROTATION (PART 1 & 2) ─────────
  describe('Role Permission Assignment', () => {
    it('Super Admin can assign permissions to a custom role', async () => {
      // Find 2 permissions
      const perms = await prisma.permission.findMany({
        where: { slug: { in: ['courses:view', 'courses:create'] } },
        take: 2,
      });

      const res = await request(app)
        .put(`/api/v1/roles/${customRoleId}/permissions`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          permissionIds: perms.map((p) => p.id),
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.permissions.length).toBe(2);
    });

    it('Can fetch permissions assigned to a role', async () => {
      const res = await request(app)
        .get(`/api/v1/roles/${customRoleId}/permissions`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
    });
  });

  // ─── 4. USER ROLE ASSIGNMENT & MULTI-ROLE (PART 3) ────────────
  describe('User Role Assignment', () => {
    it('Super Admin can assign secondary roles to a user', async () => {
      const res = await request(app)
        .put(`/api/v1/users/${counsellorUserId}/roles`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          roles: [{ roleId: customRoleId, branchId: hqBranchId }],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.userRoles.length).toBe(1);
    });

    it('Can retrieve user assigned roles', async () => {
      const res = await request(app)
        .get(`/api/v1/users/${counsellorUserId}/roles`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.primaryRole.slug).toBe('counsellor');
      expect(res.body.data.secondaryRoles.length).toBe(1);
    });

    it('Can retrieve user effective permissions (combined primary + multi-role)', async () => {
      const res = await request(app)
        .get(`/api/v1/users/${counsellorUserId}/permissions`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      // Counsellor now has both leads:* (from counsellor) AND courses:* (from custom role)
      expect(res.body.data.grantedSlugs).toContain('leads:view');
      expect(res.body.data.grantedSlugs).toContain('courses:view');
    });

    it('Prevents deleting a role while it is currently assigned to users', async () => {
      const res = await request(app)
        .delete(`/api/v1/roles/${customRoleId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/currently assigned to 1 user/i);
    });

    it('Can delete custom role after unassigning from users', async () => {
      // Unassign secondary roles
      await request(app)
        .put(`/api/v1/users/${counsellorUserId}/roles`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ roles: [] });

      const res = await request(app)
        .delete(`/api/v1/roles/${customRoleId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      customRoleId = ''; // Marked deleted
    });
  });

  // ─── 5. PRIVILEGE ESCALATION PREVENTION (PART 8) ──────────────
  describe('Privilege Escalation Prevention', () => {
    it('Non-super-admin user cannot grant Super Admin role to anyone', async () => {
      const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });

      const res = await request(app)
        .put(`/api/v1/users/${counsellorUserId}/roles`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          primaryRoleId: superAdminRole!.id,
        });

      // Denied either by missing 'users:assign' permission or by privilege escalation guard
      expect([403, 401]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('Non-super-admin user cannot modify their own roles', async () => {
      const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });

      const res = await request(app)
        .put(`/api/v1/users/${counsellorUserId}/roles`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          primaryRoleId: counsellorRole!.id,
        });

      expect([403, 401]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // ─── 6. MULTI-BRANCH ACCESS SECURITY (PART 5) ─────────────────
  describe('Multi-Branch Security Guard', () => {
    it('Super Admin can access any branch with X-Branch-Id header', async () => {
      const res = await request(app)
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .set('X-Branch-Id', jaipurBranchId);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('Super Admin can assign multiple branches to a user', async () => {
      const res = await request(app)
        .put(`/api/v1/users/${counsellorUserId}/branches`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          branchIds: [hqBranchId, jaipurBranchId],
          primaryBranchId: hqBranchId,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.userBranches.length).toBe(2);
    });
  });
});
