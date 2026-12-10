// ============================================================
//  tests/branches.test.ts
//  Comprehensive Integration Tests for the Branch Management Module.
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

const app = createApp();

describe('Stage 4 — Branch Management Module Integration Tests', () => {
  let superAdminToken: string;
  let branchManagerToken: string;
  let counsellorToken: string;

  let superAdminUserId: string;
  let branchManagerUserId: string;
  let counsellorUserId: string;
  let testMemberUserId: string;
  let inactiveUserId: string;

  let hqBranchId: string;
  let branchManagerBranchId: string; // Branch assigned to Branch Manager
  let secondaryBranchId: string; // Branch NOT assigned to Branch Manager
  let createdBranchId: string;
  let createdBranchCode: string;

  beforeAll(async () => {
    // 1. Get or create HQ branch
    const hq = await prisma.branch.upsert({
      where: { code: 'HQ' },
      update: {},
      create: {
        name: 'Vats Academy – Head Office',
        code: 'HQ',
        city: 'Delhi',
        state: 'Delhi',
        email: 'hq@vatsacademy.com',
      },
    });
    hqBranchId = hq.id;

    // 2. Fetch roles
    const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
    const branchManagerRole = await prisma.role.findUnique({ where: { slug: 'branch_manager' } });
    const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });

    // Ensure branch_manager has branches:view, branches:edit permissions
    const branchViewPerm = await prisma.permission.findUnique({ where: { slug: 'branches:view' } });
    const branchEditPerm = await prisma.permission.findUnique({ where: { slug: 'branches:edit' } });
    if (branchViewPerm && branchManagerRole) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: branchManagerRole.id,
            permissionId: branchViewPerm.id,
          },
        },
        update: {},
        create: { roleId: branchManagerRole.id, permissionId: branchViewPerm.id },
      });
    }
    if (branchEditPerm && branchManagerRole) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: branchManagerRole.id,
            permissionId: branchEditPerm.id,
          },
        },
        update: {},
        create: { roleId: branchManagerRole.id, permissionId: branchEditPerm.id },
      });
    }

    // 3. Create dedicated test branches
    const bmBranch = await prisma.branch.upsert({
      where: { code: 'BM-DELHI-01' },
      update: {},
      create: {
        name: 'Vats Academy – South Delhi',
        code: 'BM-DELHI-01',
        city: 'Delhi',
        state: 'Delhi',
        email: 'southdelhi@vatsacademy.com',
        isActive: true,
      },
    });
    branchManagerBranchId = bmBranch.id;

    const secBranch = await prisma.branch.upsert({
      where: { code: 'SEC-MUMBAI-01' },
      update: {},
      create: {
        name: 'Vats Academy – Mumbai Branch',
        code: 'SEC-MUMBAI-01',
        city: 'Mumbai',
        state: 'Maharashtra',
        email: 'mumbai@vatsacademy.com',
        isActive: true,
      },
    });
    secondaryBranchId = secBranch.id;

    const pwdHash = await bcrypt.hash('Test@1234', 10);

    // 4. Create Branch Manager User
    const bmUser = await prisma.user.upsert({
      where: { email: 'bm.test@vatsacademy.com' },
      update: { roleId: branchManagerRole!.id, branchId: branchManagerBranchId, isActive: true },
      create: {
        firstName: 'Branch',
        lastName: 'Manager',
        email: 'bm.test@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: branchManagerRole!.id,
        branchId: branchManagerBranchId,
        isActive: true,
      },
    });
    branchManagerUserId = bmUser.id;

    // Assign BM to their branch in UserBranch
    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: bmUser.id, branchId: branchManagerBranchId } },
      update: { isPrimary: true },
      create: { userId: bmUser.id, branchId: branchManagerBranchId, isPrimary: true },
    });

    // 5. Create Counsellor User
    const counsellorUser = await prisma.user.upsert({
      where: { email: 'counsellor.branch.test@vatsacademy.com' },
      update: { roleId: counsellorRole!.id, branchId: hqBranchId, isActive: true },
      create: {
        firstName: 'Branch',
        lastName: 'Counsellor',
        email: 'counsellor.branch.test@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: counsellorRole!.id,
        branchId: hqBranchId,
        isActive: true,
      },
    });
    counsellorUserId = counsellorUser.id;

    // 6. Create Test Member User (for user assignment tests)
    const memberUser = await prisma.user.upsert({
      where: { email: 'member.test@vatsacademy.com' },
      update: { isActive: true },
      create: {
        firstName: 'Test',
        lastName: 'Member',
        email: 'member.test@vatsacademy.com',
        passwordHash: pwdHash,
        isActive: true,
      },
    });
    testMemberUserId = memberUser.id;

    // 7. Create Inactive User
    const inactUser = await prisma.user.upsert({
      where: { email: 'inactive.user@vatsacademy.com' },
      update: { isActive: false },
      create: {
        firstName: 'Inactive',
        lastName: 'User',
        email: 'inactive.user@vatsacademy.com',
        passwordHash: pwdHash,
        isActive: false,
      },
    });
    inactiveUserId = inactUser.id;

    // 8. Log in as Super Admin
    const superAdminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@vatsacademy.com', password: 'Admin@123!' });
    superAdminToken = superAdminRes.body.data.tokens.accessToken;
    superAdminUserId = superAdminRes.body.data.user.id;

    // 9. Log in as Branch Manager
    const bmRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'bm.test@vatsacademy.com', password: 'Test@1234' });
    branchManagerToken = bmRes.body.data.tokens.accessToken;

    // 10. Log in as Counsellor
    const counsellorRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'counsellor.branch.test@vatsacademy.com', password: 'Test@1234' });
    counsellorToken = counsellorRes.body.data.tokens.accessToken;
  });

  // ══════════════════════════════════════════════════════════
  //  1. BRANCH CREATION & VALIDATION
  // ══════════════════════════════════════════════════════════
  describe('1. Branch Creation & Validation', () => {
    it('1.1 should create a new branch with valid fields by Super Admin', async () => {
      const code = `TEST-${Date.now().toString().slice(-4)}`;
      createdBranchCode = code;

      const res = await request(app)
        .post('/api/v1/branches')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Vats Academy – Noida Cyber Hub',
          code,
          address: 'Sector 62, Electronic City',
          city: 'Noida',
          state: 'Uttar Pradesh',
          country: 'India',
          pincode: '201309',
          phone: '+91-9876543210',
          email: 'noida@vatsacademy.com',
          managerId: branchManagerUserId,
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.code).toBe(code);
      expect(res.body.data.name).toBe('Vats Academy – Noida Cyber Hub');
      expect(res.body.data.city).toBe('Noida');
      expect(res.body.data.country).toBe('India');
      expect(res.body.data.pincode).toBe('201309');
      expect(res.body.data.manager).toBeDefined();
      expect(res.body.data.manager.id).toBe(branchManagerUserId);

      createdBranchId = res.body.data.id;
    });

    it('1.2 should reject duplicate branch code with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/branches')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Duplicate Branch Name',
          code: createdBranchCode,
          city: 'Delhi',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it('1.3 should reject creation with missing required fields (name / code)', async () => {
      const res = await request(app)
        .post('/api/v1/branches')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          city: 'Agra',
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
    });

    it('1.4 should reject creation with invalid branch code format (spaces / symbols)', async () => {
      const res = await request(app)
        .post('/api/v1/branches')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Invalid Code Branch',
          code: 'INVALID CODE!',
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
    });

    it('1.5 should reject creation when assigned manager is inactive', async () => {
      const res = await request(app)
        .post('/api/v1/branches')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Inactive Manager Branch',
          code: `INACT-${Date.now().toString().slice(-4)}`,
          managerId: inactiveUserId,
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/inactive user as branch manager/i);
    });

    it('1.6 should reject branch creation by non-permitted user (Counsellor)', async () => {
      const res = await request(app)
        .post('/api/v1/branches')
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          name: 'Unauthorized Branch Creation',
          code: 'UNAUTH-01',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  2. BRANCH LISTING, SEARCH, FILTER & MULTI-BRANCH ISOLATION
  // ══════════════════════════════════════════════════════════
  describe('2. Branch Listing, Filters & Multi-Branch Scoping', () => {
    it('2.1 Super Admin lists all branches with pagination meta', async () => {
      const res = await request(app)
        .get('/api/v1/branches?page=1&limit=10')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
      expect(res.body.meta).toHaveProperty('total');
      expect(res.body.meta).toHaveProperty('totalPages');
      expect(res.body.meta.page).toBe(1);
    });

    it('2.2 should filter branches by city', async () => {
      const res = await request(app)
        .get('/api/v1/branches?city=Noida')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      res.body.data.forEach((b: any) => {
        expect(b.city).toBe('Noida');
      });
    });

    it('2.3 should search branches by name or code keyword', async () => {
      const res = await request(app)
        .get(`/api/v1/branches?search=${createdBranchCode}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe(createdBranchId);
    });

    it('2.4 MULTI-BRANCH ISOLATION: Branch Manager only sees their assigned branch in list', async () => {
      const res = await request(app)
        .get('/api/v1/branches')
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      // Branch Manager must NOT see secondary branch (Mumbai)
      const returnedIds = res.body.data.map((b: any) => b.id);
      expect(returnedIds).toContain(branchManagerBranchId);
      expect(returnedIds).not.toContain(secondaryBranchId);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  3. BRANCH DETAILS & CROSS-BRANCH IDOR PROTECTION
  // ══════════════════════════════════════════════════════════
  describe('3. Branch Details & Cross-Branch IDOR Protection', () => {
    it('3.1 Super Admin can get any branch details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/branches/${createdBranchId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdBranchId);
      expect(res.body.data.code).toBe(createdBranchCode);
      expect(res.body.data._count).toBeDefined();
    });

    it('3.2 Branch Manager can get details of their assigned branch', async () => {
      const res = await request(app)
        .get(`/api/v1/branches/${branchManagerBranchId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(branchManagerBranchId);
    });

    it('3.3 CROSS-BRANCH IDOR: Branch Manager is forbidden from accessing unassigned branch', async () => {
      const res = await request(app)
        .get(`/api/v1/branches/${secondaryBranchId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/cross-branch violation|access denied/i);
    });

    it('3.4 Returns 404 for non-existent branch ID', async () => {
      const res = await request(app)
        .get('/api/v1/branches/cuidnonexistent999999999')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  4. BRANCH UPDATES & STATUS MANAGEMENT
  // ══════════════════════════════════════════════════════════
  describe('4. Branch Updates & Status Changes', () => {
    it('4.1 Super Admin updates branch details', async () => {
      const res = await request(app)
        .patch(`/api/v1/branches/${createdBranchId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Vats Academy – Noida Tech Zone',
          phone: '+91-9988776655',
          pincode: '201301',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Vats Academy – Noida Tech Zone');
      expect(res.body.data.phone).toBe('+91-9988776655');
      expect(res.body.data.pincode).toBe('201301');
    });

    it('4.2 Rejects update that causes branch code collision', async () => {
      const res = await request(app)
        .patch(`/api/v1/branches/${createdBranchId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          code: 'HQ', // Clashes with Head Office
        });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already in use/i);
    });

    it('4.3 Branch Manager cannot update an unassigned branch (IDOR check)', async () => {
      const res = await request(app)
        .patch(`/api/v1/branches/${secondaryBranchId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          name: 'Hacked Mumbai Branch Name',
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/cross-branch violation|access denied/i);
    });

    it('4.4 Toggles branch active status to inactive', async () => {
      const res = await request(app)
        .patch(`/api/v1/branches/${createdBranchId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    });

    it('4.5 Toggles branch active status back to active', async () => {
      const res = await request(app)
        .patch(`/api/v1/branches/${createdBranchId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ isActive: true });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(true);
    });

    it('4.6 Protects Head Office (HQ) from deactivation', async () => {
      const res = await request(app)
        .patch(`/api/v1/branches/${hqBranchId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Head Office \(HQ\) branch cannot be deactivated/i);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  5. BRANCH USER ASSIGNMENTS & DEFAULT BRANCH
  // ══════════════════════════════════════════════════════════
  describe('5. Branch User Assignments & Default Branch', () => {
    it('5.1 Assigns an active user to a branch', async () => {
      const res = await request(app)
        .post(`/api/v1/branches/${createdBranchId}/users`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: testMemberUserId,
          isPrimary: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.userId).toBe(testMemberUserId);
      expect(res.body.data.branchId).toBe(createdBranchId);
      expect(res.body.data.isPrimary).toBe(true);

      // Verify user's branchId updated in database
      const user = await prisma.user.findUnique({ where: { id: testMemberUserId } });
      expect(user?.branchId).toBe(createdBranchId);
    });

    it('5.2 Rejects duplicate user assignment with 409 Conflict', async () => {
      const res = await request(app)
        .post(`/api/v1/branches/${createdBranchId}/users`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: testMemberUserId,
        });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already assigned/i);
    });

    it('5.3 Rejects assigning an inactive user to a branch', async () => {
      const res = await request(app)
        .post(`/api/v1/branches/${createdBranchId}/users`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: inactiveUserId,
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/inactive user/i);
    });

    it('5.4 Lists users assigned to a branch', async () => {
      const res = await request(app)
        .get(`/api/v1/branches/${createdBranchId}/users`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((item: any) => item.userId === testMemberUserId)).toBe(true);
    });

    it('5.5 Lists branches assigned to a user via /branches/users/:userId', async () => {
      const res = await request(app)
        .get(`/api/v1/branches/users/${testMemberUserId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.id).toBe(testMemberUserId);
      expect(res.body.data.branches.some((b: any) => b.id === createdBranchId)).toBe(true);
    });

    it('5.6 Lists branches assigned to a user via /users/:id/branches', async () => {
      const res = await request(app)
        .get(`/api/v1/users/${testMemberUserId}/branches`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.userId).toBe(testMemberUserId);
      expect(res.body.data.branches.some((b: any) => b.id === createdBranchId)).toBe(true);
    });

    it('5.7 Configures default primary branch via PATCH /:id/users/:userId/primary', async () => {
      // First assign member to secondary branch
      await request(app)
        .post(`/api/v1/branches/${secondaryBranchId}/users`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ userId: testMemberUserId, isPrimary: false });

      // Now set secondary branch as primary
      const res = await request(app)
        .patch(`/api/v1/branches/${secondaryBranchId}/users/${testMemberUserId}/primary`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const user = await prisma.user.findUnique({ where: { id: testMemberUserId } });
      expect(user?.branchId).toBe(secondaryBranchId);
    });

    it('5.8 Removes user from branch', async () => {
      const res = await request(app)
        .delete(`/api/v1/branches/${createdBranchId}/users/${testMemberUserId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify user no longer in createdBranchId
      const assignment = await prisma.userBranch.findUnique({
        where: { userId_branchId: { userId: testMemberUserId, branchId: createdBranchId } },
      });
      expect(assignment).toBeNull();
    });

    it('5.9 Returns 404 when removing user not assigned to the branch', async () => {
      const res = await request(app)
        .delete(`/api/v1/branches/${createdBranchId}/users/${testMemberUserId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/not assigned/i);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  6. BRANCH DELETION & AUDIT LOGS
  // ══════════════════════════════════════════════════════════
  describe('6. Branch Deletion & Audit Logging', () => {
    it('6.1 Protects Head Office (HQ) from deletion', async () => {
      const res = await request(app)
        .delete(`/api/v1/branches/${hqBranchId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Head Office \(HQ\) branch cannot be deleted/i);
    });

    it('6.2 Soft-deletes a branch successfully', async () => {
      const res = await request(app)
        .delete(`/api/v1/branches/${createdBranchId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify soft delete in DB
      const branchInDb = await prisma.branch.findUnique({ where: { id: createdBranchId } });
      expect(branchInDb?.deletedAt).not.toBeNull();
      expect(branchInDb?.isActive).toBe(false);
    });

    it('6.3 Returns 404 when querying soft-deleted branch by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/branches/${createdBranchId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
    });

    it('6.4 Soft-deleted branch is excluded from branch listing', async () => {
      const res = await request(app)
        .get('/api/v1/branches')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      const ids = res.body.data.map((b: any) => b.id);
      expect(ids).not.toContain(createdBranchId);
    });

    it('6.5 Verifies audit log entries were recorded in MySQL', async () => {
      const auditEntries = await prisma.auditLog.findMany({
        where: { module: 'branches' },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });

      expect(auditEntries.length).toBeGreaterThanOrEqual(1);
      const actions = auditEntries.map((e) => e.action);
      expect(actions).toContain('BRANCH_CREATE');
      expect(actions).toContain('BRANCH_DELETE');
    });
  });

  // ══════════════════════════════════════════════════════════
  //  7. UNHEALTHY / UNAUTHENTICATED REQUESTS
  // ══════════════════════════════════════════════════════════
  describe('7. Unauthenticated Requests', () => {
    it('7.1 Rejects request with missing token with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/branches');
      expect(res.status).toBe(401);
    });
  });
});
