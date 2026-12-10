// ============================================================
//  tests/admissions.test.ts
//  Comprehensive Integration Tests for Stage 7 — Admission CRM Module.
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

const app = createApp();

describe('Stage 7 — Admission CRM Module Integration Tests', () => {
  let superAdminToken: string;
  let branchManagerToken: string;
  let counsellorToken: string;

  let superAdminUserId: string;
  let branchManagerUserId: string;
  let counsellorUserId: string;

  let hqBranchId: string;
  let bmBranchId: string; // Branch assigned to Branch Manager & Counsellor
  let secondaryBranchId: string; // Secondary branch (unauthorized for BM & Counsellor)

  let testUniversityId: string;
  let testCollegeId: string;
  let testCourseId: string;
  let testSessionId: string;
  let testIntakeId: string;

  let createdLeadId: string;
  let createdLeadNo: string;
  let secondaryLeadId: string;
  let testFollowUpId: string;

  let createdApplicationId: string;
  let createdApplicationNo: string;
  let secondaryApplicationId: string;
  let testAppDocId: string;
  let convertedStudentId: string;

  beforeAll(async () => {
    // 0. Clean up existing test data
    await prisma.applicationDocument.deleteMany({});
    await prisma.admission.deleteMany({});
    await prisma.leadAssignment.deleteMany({});
    await prisma.leadFollowUp.deleteMany({});
    await prisma.counsellingSession.deleteMany({});
    await prisma.lead.deleteMany({});

    // 1. Branches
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

    const bmBranch = await prisma.branch.upsert({
      where: { code: 'BM-CRM-01' },
      update: {},
      create: {
        name: 'Vats Academy – West Delhi',
        code: 'BM-CRM-01',
        city: 'Delhi',
        state: 'Delhi',
        email: 'westdelhi@vatsacademy.com',
      },
    });
    bmBranchId = bmBranch.id;

    const secBranch = await prisma.branch.upsert({
      where: { code: 'SEC-CRM-02' },
      update: {},
      create: {
        name: 'Vats Academy – Jaipur Branch',
        code: 'SEC-CRM-02',
        city: 'Jaipur',
        state: 'Rajasthan',
        email: 'jaipur@vatsacademy.com',
      },
    });
    secondaryBranchId = secBranch.id;

    const pwdHash = await bcrypt.hash('Test@1234', 10);

    // 2. Roles
    const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
    const branchManagerRole = await prisma.role.findUnique({ where: { slug: 'branch_manager' } });
    const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });

    // Grant all leads, admissions, counselling, students permissions to branch_manager for tests
    const crmPerms = await prisma.permission.findMany({
      where: { module: { in: ['leads', 'admissions', 'counselling', 'students', 'documents'] } },
    });
    for (const p of crmPerms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: branchManagerRole!.id, permissionId: p.id } },
        update: {},
        create: { roleId: branchManagerRole!.id, permissionId: p.id },
      });
    }

    // 3. Super Admin Token
    const superAdminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@vatsacademy.com', password: 'Admin@123!' });
    superAdminToken = superAdminRes.body.data.tokens.accessToken;
    superAdminUserId = superAdminRes.body.data.user.id;

    // 4. Branch Manager User
    const bmUser = await prisma.user.upsert({
      where: { email: 'bm.crm.test@vatsacademy.com' },
      update: { roleId: branchManagerRole!.id, branchId: bmBranchId, isActive: true },
      create: {
        firstName: 'CRM',
        lastName: 'Manager',
        email: 'bm.crm.test@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: branchManagerRole!.id,
        branchId: bmBranchId,
        isActive: true,
      },
    });
    branchManagerUserId = bmUser.id;

    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: bmUser.id, branchId: bmBranchId } },
      update: { isPrimary: true },
      create: { userId: bmUser.id, branchId: bmBranchId, isPrimary: true },
    });

    const bmRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'bm.crm.test@vatsacademy.com', password: 'Test@1234' });
    branchManagerToken = bmRes.body.data.tokens.accessToken;

    // 5. Counsellor User (attached to bmBranch)
    const counsUser = await prisma.user.upsert({
      where: { email: 'counsellor.crm.test@vatsacademy.com' },
      update: { roleId: counsellorRole!.id, branchId: bmBranchId, isActive: true },
      create: {
        firstName: 'Senior',
        lastName: 'Counsellor',
        email: 'counsellor.crm.test@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: counsellorRole!.id,
        branchId: bmBranchId,
        isActive: true,
      },
    });
    counsellorUserId = counsUser.id;

    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: counsUser.id, branchId: bmBranchId } },
      update: { isPrimary: true },
      create: { userId: counsUser.id, branchId: bmBranchId, isPrimary: true },
    });

    const counsRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'counsellor.crm.test@vatsacademy.com', password: 'Test@1234' });
    counsellorToken = counsRes.body.data.tokens.accessToken;

    // 6. Seed Academic Master Entities
    const university = await prisma.university.upsert({
      where: { code: 'CRM-UNIV-01' },
      update: {},
      create: {
        name: 'CRM Apex University',
        code: 'CRM-UNIV-01',
        type: 'private',
        city: 'Delhi',
        state: 'Delhi',
        isActive: true,
      },
    });
    testUniversityId = university.id;

    const college = await prisma.college.upsert({
      where: { code: 'CRM-CLG-01' },
      update: {},
      create: {
        name: 'CRM Institute of Technology',
        code: 'CRM-CLG-01',
        universityId: testUniversityId,
        isActive: true,
      },
    });
    testCollegeId = college.id;

    const course = await prisma.course.upsert({
      where: { code: 'CRM-BTECH-CS' },
      update: {},
      create: {
        name: 'Bachelor of Technology in CS',
        code: 'CRM-BTECH-CS',
        level: 'undergraduate',
        collegeId: testCollegeId,
        duration: 4,
        fees: 150000.0,
        isActive: true,
      },
    });
    testCourseId = course.id;

    const session = await prisma.academicSession.upsert({
      where: { code: 'CRM-SESSION-2026' },
      update: {},
      create: {
        name: 'CRM Academic Session 2026-2027',
        code: 'CRM-SESSION-2026',
        year: 2026,
        startDate: new Date('2026-08-01'),
        endDate: new Date('2027-05-31'),
        isActive: true,
      },
    });
    testSessionId = session.id;

    const intake = await prisma.intake.upsert({
      where: { id: 'crm-test-intake-01' },
      update: {},
      create: {
        id: 'crm-test-intake-01',
        name: 'CRM Autumn Intake 2026',
        academicSessionId: testSessionId,
        courseId: testCourseId,
        startDate: new Date('2026-08-15'),
        capacity: 120,
        status: 'open',
        isActive: true,
      },
    });
    testIntakeId = intake.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ════════════════════════════════════════════════════════════
  //  1. LEAD MANAGEMENT
  // ════════════════════════════════════════════════════════════
  describe('1. Lead Management API', () => {
    it('1.1 should create a new lead with atomic LEAD-YYYY-BRANCH-XXXX code', async () => {
      const payload = {
        firstName: 'Aarav',
        lastName: 'Sharma',
        email: 'aarav.sharma@example.com',
        phone: '9876543210',
        alternatePhone: '9876543211',
        dateOfBirth: '2004-05-15',
        gender: 'male',
        address: '42 Ring Road',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        source: 'website',
        priority: 'high',
        branchId: bmBranchId,
        universityId: testUniversityId,
        collegeId: testCollegeId,
        courseId: testCourseId,
        academicSessionId: testSessionId,
        intakeId: testIntakeId,
        notes: 'Inquired for B.Tech CSE',
      };

      const res = await request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.leadNo).toMatch(/^LEAD-\d{4}-BM-CRM-01-\d{4}$/);
      expect(res.body.data.status).toBe('new');
      expect(res.body.data.phone).toBe('9876543210');

      createdLeadId = res.body.data.id;
      createdLeadNo = res.body.data.leadNo;
    });

    it('1.2 should reject duplicate lead phone number within the same branch (409 Conflict)', async () => {
      const payload = {
        firstName: 'Duplicate',
        lastName: 'Person',
        email: 'duplicate@example.com',
        phone: '9876543210', // Same phone in same branch
        branchId: bmBranchId,
      };

      const res = await request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send(payload);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already exists in this branch/i);
    });

    it('1.3 should allow same phone number in a different branch', async () => {
      const payload = {
        firstName: 'CrossBranch',
        lastName: 'Student',
        email: 'cross.branch@example.com',
        phone: '9876543210', // Same phone but in secondary branch
        branchId: secondaryBranchId,
      };

      const res = await request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.data.branchId).toBe(secondaryBranchId);
      secondaryLeadId = res.body.data.id;
    });

    it('1.4 should reject lead creation with invalid phone (422 Unprocessable Entity)', async () => {
      const payload = {
        firstName: 'Invalid',
        lastName: 'Phone',
        phone: '123', // Too short
        branchId: bmBranchId,
      };

      const res = await request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send(payload);

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('1.5 should list leads with pagination and search filter', async () => {
      const res = await request(app)
        .get('/api/v1/leads')
        .query({ search: 'Aarav', page: 1, limit: 10 })
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].firstName).toBe('Aarav');
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
    });

    it('1.6 should fetch single lead by ID with relations', async () => {
      const res = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdLeadId);
      expect(res.body.data.branch).toBeDefined();
      expect(res.body.data.course).toBeDefined();
      expect(res.body.data.university).toBeDefined();
    });

    it('1.7 should update lead details', async () => {
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({ priority: 'urgent', notes: 'Updated notes from counselor' });

      expect(res.status).toBe(200);
      expect(res.body.data.priority).toBe('urgent');
    });
  });

  // ════════════════════════════════════════════════════════════
  //  2. MULTI-BRANCH ISOLATION & IDOR GUARDS
  // ════════════════════════════════════════════════════════════
  describe('2. Multi-Branch Isolation & IDOR Guards', () => {
    it('2.1 should deny Branch Manager access to leads in unauthorized branch (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/v1/leads/${secondaryLeadId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/cross-branch violation/i);
    });

    it('2.2 should deny Branch Manager creating leads in unauthorized branch (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/v1/leads')
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          firstName: 'Unauthorized',
          lastName: 'Lead',
          phone: '9988776655',
          branchId: secondaryBranchId, // Branch manager only has BM-CRM-01
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/cross-branch violation/i);
    });
  });

  // ════════════════════════════════════════════════════════════
  //  3. LEAD ASSIGNMENT & AUDIT HISTORY
  // ════════════════════════════════════════════════════════════
  describe('3. Lead Assignment & History', () => {
    it('3.1 should assign lead to a counsellor and record immutable assignment log', async () => {
      const res = await request(app)
        .post(`/api/v1/leads/${createdLeadId}/assign`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          assignedToId: counsellorUserId,
          reason: 'Allocating to senior tech admissions counsellor',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.assignedToId).toBe(counsellorUserId);
      expect(res.body.data.status).toBe('assigned');
    });

    it('3.2 should fetch assignment audit history for the lead', async () => {
      const res = await request(app)
        .get(`/api/v1/leads/${createdLeadId}/assignments`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].assignedTo.id).toBe(counsellorUserId);
      expect(res.body.data[0].reason).toMatch(/allocating to senior/i);
    });
  });

  // ════════════════════════════════════════════════════════════
  //  4. LEAD FOLLOW-UPS
  // ════════════════════════════════════════════════════════════
  describe('4. Lead Follow-Ups', () => {
    it('4.1 should schedule a follow-up and transition lead status to contacted', async () => {
      const scheduledDate = new Date(Date.now() + 86400000).toISOString(); // Tomorrow
      const res = await request(app)
        .post(`/api/v1/leads/${createdLeadId}/follow-ups`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          type: 'phone_call',
          scheduledAt: scheduledDate,
          remarks: 'Follow up on course curriculum questions and fee structure',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.status).toBe('scheduled');
      expect(res.body.data.type).toBe('phone_call');

      testFollowUpId = res.body.data.id;

      // Verify lead status moved to contacted and nextFollowUpDate is set
      const leadRes = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${counsellorToken}`);
      expect(leadRes.body.data.status).toBe('contacted');
      expect(leadRes.body.data.nextFollowUpDate).toBeDefined();
    });

    it('4.2 should complete a scheduled follow-up with outcome and remarks', async () => {
      const nextDate = new Date(Date.now() + 172800000).toISOString(); // 2 days later
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}/follow-ups/${testFollowUpId}/complete`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          outcome: 'interested',
          remarks: 'Student was very responsive and wants in-person counselling',
          nextFollowUpDate: nextDate,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('completed');
      expect(res.body.data.outcome).toBe('interested');
    });

    it('4.3 should list all follow-ups for a lead', async () => {
      const res = await request(app)
        .get(`/api/v1/leads/${createdLeadId}/follow-ups`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ════════════════════════════════════════════════════════════
  //  5. IN-DEPTH COUNSELLING SESSIONS
  // ════════════════════════════════════════════════════════════
  describe('5. Counselling Sessions', () => {
    it('5.1 should record in-depth counselling session and update lead to counselled', async () => {
      const res = await request(app)
        .post(`/api/v1/leads/${createdLeadId}/counselling`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          mode: 'in_person',
          studentBackground: '12th PCM with 88% aggregate',
          careerAspirations: 'Software Engineering and AI Development',
          recommendedCourses: 'B.Tech CSE with AI/ML specialization',
          outcome: 'highly_interested',
          nextAction: 'Initiate application form submission',
          remarks: 'Parents accompanied student, very satisfied with campus facilities',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.outcome).toBe('highly_interested');

      // Verify lead status moved to counselled
      const leadRes = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${counsellorToken}`);
      expect(leadRes.body.data.status).toBe('counselled');
    });

    it('5.2 should list counselling sessions for the lead', async () => {
      const res = await request(app)
        .get(`/api/v1/leads/${createdLeadId}/counselling`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].mode).toBe('in_person');
    });
  });

  // ════════════════════════════════════════════════════════════
  //  6. APPLICATION MANAGEMENT
  // ════════════════════════════════════════════════════════════
  describe('6. Application Management API', () => {
    it('6.1 should create admission application and update linked lead status to application_created', async () => {
      const res = await request(app)
        .post('/api/v1/admissions')
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          leadId: createdLeadId,
          branchId: bmBranchId,
          universityId: testUniversityId,
          collegeId: testCollegeId,
          courseId: testCourseId,
          academicSessionId: testSessionId,
          intakeId: testIntakeId,
          firstName: 'Aarav',
          lastName: 'Sharma',
          email: 'aarav.sharma@example.com',
          phone: '9876543210',
          dateOfBirth: '2004-05-15',
          gender: 'male',
          notes: 'Standard application submission',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.applicationNo).toMatch(/^APP-\d{4}-BM-CRM-01-\d{4}$/);
      expect(res.body.data.status).toBe('submitted');

      createdApplicationId = res.body.data.id;
      createdApplicationNo = res.body.data.applicationNo;

      // Verify linked lead is now application_created
      const leadRes = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${counsellorToken}`);
      expect(leadRes.body.data.status).toBe('application_created');
    });

    it('6.2 should enforce IDOR guard on application viewing (403 Forbidden for unauthorized branch)', async () => {
      // Create an application in secondary branch using Super Admin
      const secRes = await request(app)
        .post('/api/v1/admissions')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          branchId: secondaryBranchId,
          courseId: testCourseId,
          firstName: 'Jaipur',
          lastName: 'Applicant',
          phone: '9811223344',
        });
      secondaryApplicationId = secRes.body.data.id;

      // Branch Manager trying to access secondary branch application
      const res = await request(app)
        .get(`/api/v1/admissions/${secondaryApplicationId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/cross-branch violation/i);
    });

    it('6.3 should list applications with branch scoping and filters', async () => {
      const res = await request(app)
        .get('/api/v1/admissions')
        .query({ status: 'submitted' })
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].applicationNo).toBe(createdApplicationNo);
    });

    it('6.4 should fetch application by ID with full relations', async () => {
      const res = await request(app)
        .get(`/api/v1/admissions/${createdApplicationId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdApplicationId);
      expect(res.body.data.course).toBeDefined();
      expect(res.body.data.branch).toBeDefined();
    });
  });

  // ════════════════════════════════════════════════════════════
  //  7. APPLICATION DOCUMENTS
  // ════════════════════════════════════════════════════════════
  describe('7. Application Document Management', () => {
    it('7.1 should upload document to application and move draft to under_review', async () => {
      const res = await request(app)
        .post(`/api/v1/admissions/${createdApplicationId}/documents`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          name: '12th Marksheet',
          type: 'marksheet_12th',
          filePath: '/uploads/admissions/marksheet_12th.pdf',
          mimeType: 'application/pdf',
          size: 1024500,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.status).toBe('pending');

      testAppDocId = res.body.data.id;
    });

    it('7.2 should verify application document', async () => {
      const res = await request(app)
        .patch(`/api/v1/admissions/${createdApplicationId}/documents/${testAppDocId}/verify`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          status: 'verified',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('verified');
      expect(res.body.data.verifiedBy).toBeDefined();
    });

    it('7.3 should reject document when rejectionReason is provided and move application to documents_pending', async () => {
      // Upload second document
      const doc2Res = await request(app)
        .post(`/api/v1/admissions/${createdApplicationId}/documents`)
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          name: 'Transfer Certificate',
          type: 'transfer_certificate',
          filePath: '/uploads/admissions/tc_blurry.pdf',
          mimeType: 'application/pdf',
          size: 500200,
        });
      const doc2Id = doc2Res.body.data.id;

      // Rejecting without reason should fail validation (422)
      const invalidRes = await request(app)
        .patch(`/api/v1/admissions/${createdApplicationId}/documents/${doc2Id}/verify`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({ status: 'rejected' });
      expect(invalidRes.status).toBe(422);

      // Reject with mandatory reason
      const rejectRes = await request(app)
        .patch(`/api/v1/admissions/${createdApplicationId}/documents/${doc2Id}/verify`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          status: 'rejected',
          rejectionReason: 'The uploaded file is blurry and unreadable. Please re-upload.',
        });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.data.status).toBe('rejected');
      expect(rejectRes.body.data.rejectionReason).toMatch(/blurry and unreadable/i);

      // Verify application moved to documents_pending
      const appRes = await request(app)
        .get(`/api/v1/admissions/${createdApplicationId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);
      expect(appRes.body.data.status).toBe('documents_pending');

      // Delete the rejected document for clean state
      const delRes = await request(app)
        .delete(`/api/v1/admissions/${createdApplicationId}/documents/${doc2Id}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);
      expect(delRes.status).toBe(200);
    });
  });

  // ════════════════════════════════════════════════════════════
  //  8. APPLICATION REVIEW & ADMISSION CONFIRMATION
  // ════════════════════════════════════════════════════════════
  describe('8. Application Review & Admission Confirmation', () => {
    it('8.1 should reject confirmation if application is not approved (400 Bad Request)', async () => {
      const res = await request(app)
        .post(`/api/v1/admissions/${createdApplicationId}/confirm`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({ notes: 'Premature confirmation attempt' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/must be approved before admission can be confirmed/i);
    });

    it('8.2 should approve application and record approver details', async () => {
      const res = await request(app)
        .patch(`/api/v1/admissions/${createdApplicationId}/review`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          status: 'approved',
          notes: 'All documents verified and eligibility criteria satisfied',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('approved');
      expect(res.body.data.approvedBy).toBeDefined();
    });

    it('8.3 should confirm admission and assign ADM-YYYY-BRANCH-XXXX code', async () => {
      const res = await request(app)
        .post(`/api/v1/admissions/${createdApplicationId}/confirm`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({ notes: 'Seat reservation confirmed and registration fee paid' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('confirmed');
      expect(res.body.data.admissionNo).toMatch(/^ADM-\d{4}-BM-CRM-01-\d{4}$/);
      expect(res.body.data.confirmedAt).toBeDefined();
    });
  });

  // ════════════════════════════════════════════════════════════
  //  9. IDEMPOTENT CONVERSION TO STAGE 6 STUDENT
  // ════════════════════════════════════════════════════════════
  describe('9. Idempotent Conversion to Student', () => {
    it('9.1 should convert confirmed admission to a Stage 6 Student and migrate verified documents', async () => {
      const res = await request(app)
        .post(`/api/v1/admissions/${createdApplicationId}/convert-to-student`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          bloodGroup: 'O+',
          category: 'General',
          addressLine1: '42 Ring Road, South Ext.',
          city: 'Delhi',
          state: 'Delhi',
          pincode: '110049',
          notes: 'Full student onboarding conversion',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.student).toBeDefined();
      expect(res.body.data.student.studentCode).toMatch(/^VAT-\d{4}-BM-CRM-01-\d{4}$/);
      expect(res.body.data.student.status).toBe('admitted');
      expect(res.body.data.alreadyConverted).toBe(false);

      convertedStudentId = res.body.data.student.id;

      // Verify admission record is converted and linked to student
      const appRes = await request(app)
        .get(`/api/v1/admissions/${createdApplicationId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);
      expect(appRes.body.data.status).toBe('converted');
      expect(appRes.body.data.studentId).toBe(convertedStudentId);

      // Verify linked lead is now admitted
      const leadRes = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);
      expect(leadRes.body.data.status).toBe('admitted');

      // Verify document migration into Stage 6 Student Documents
      const studentDocs = await prisma.document.findMany({
        where: { studentId: convertedStudentId },
      });
      expect(studentDocs.length).toBeGreaterThanOrEqual(1);
      expect(studentDocs[0].name).toBe('12th Marksheet');
      expect(studentDocs[0].status).toBe('verified');
    });

    it('9.2 should be IDEMPOTENT: repeating conversion returns existing student without duplicating', async () => {
      const res = await request(app)
        .post(`/api/v1/admissions/${createdApplicationId}/convert-to-student`)
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          bloodGroup: 'O+',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.alreadyConverted).toBe(true);
      expect(res.body.data.student.id).toBe(convertedStudentId);
      expect(res.body.data.message).toMatch(/already been converted/i);
    });
  });

  // ════════════════════════════════════════════════════════════
  //  10. CRM DASHBOARD METRICS
  // ════════════════════════════════════════════════════════════
  describe('10. CRM Dashboard Metrics', () => {
    it('10.1 should fetch branch-scoped dashboard metrics for Branch Manager', async () => {
      const res = await request(app)
        .get('/api/v1/admissions/dashboard')
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalLeads).toBeGreaterThanOrEqual(1);
      expect(res.body.data.totalApplications).toBeGreaterThanOrEqual(1);
      expect(res.body.data.convertedStudents).toBeGreaterThanOrEqual(1);
      expect(typeof res.body.data.conversionRate).toBe('number');
    });

    it('10.2 should fetch system-wide dashboard metrics for Super Admin', async () => {
      const res = await request(app)
        .get('/api/v1/admissions/dashboard')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalLeads).toBeGreaterThanOrEqual(2); // BM branch + Secondary branch
    });
  });

  // ════════════════════════════════════════════════════════════
  //  11. CLEAN DELETION
  // ════════════════════════════════════════════════════════════
  describe('11. Deletion & Cleanup', () => {
    it('11.1 should soft delete application', async () => {
      const res = await request(app)
        .delete(`/api/v1/admissions/${secondaryApplicationId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);

      // Verify soft deletion
      const checkRes = await request(app)
        .get(`/api/v1/admissions/${secondaryApplicationId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(checkRes.status).toBe(404);
    });

    it('11.2 should soft delete lead', async () => {
      const res = await request(app)
        .delete(`/api/v1/leads/${secondaryLeadId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);

      // Verify soft deletion
      const checkRes = await request(app)
        .get(`/api/v1/leads/${secondaryLeadId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(checkRes.status).toBe(404);
    });
  });
});
