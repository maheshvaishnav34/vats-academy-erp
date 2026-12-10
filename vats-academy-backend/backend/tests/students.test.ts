// ============================================================
//  tests/students.test.ts
//  Comprehensive Integration Tests for the Student Management Module.
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

const app = createApp();

describe('Stage 5 — Student Management Module Integration Tests', () => {
  let superAdminToken: string;
  let branchManagerToken: string;
  let counsellorToken: string;

  let superAdminUserId: string;
  let branchManagerUserId: string;
  let counsellorUserId: string;
  let studentUserAccount1Id: string;
  let studentUserAccount2Id: string;

  let hqBranchId: string;
  let bmBranchId: string; // Branch assigned to Branch Manager
  let secondaryBranchId: string; // Branch NOT assigned to Branch Manager

  let createdStudentId: string;
  let createdStudentCode: string;
  let secondaryStudentId: string;

  let testAddressId: string;
  let testGuardianId: string;
  let testHistoryId: string;
  let testDocId: string;
  let testNoteId: string;

  let testUniversityId: string;
  let testCollegeId: string;
  let testCourseId: string;
  let testSessionId: string;
  let testIntakeId: string;
  let academicStudentId: string;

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

    // 2. Branch Manager branch & secondary branch
    const bmBranch = await prisma.branch.upsert({
      where: { code: 'BM-DELHI-01' },
      update: {},
      create: {
        name: 'Vats Academy – South Delhi',
        code: 'BM-DELHI-01',
        city: 'Delhi',
        state: 'Delhi',
        email: 'southdelhi@vatsacademy.com',
      },
    });
    bmBranchId = bmBranch.id;

    const secBranch = await prisma.branch.upsert({
      where: { code: 'SEC-MUMBAI-01' },
      update: {},
      create: {
        name: 'Vats Academy – Mumbai Branch',
        code: 'SEC-MUMBAI-01',
        city: 'Mumbai',
        state: 'Maharashtra',
        email: 'mumbai@vatsacademy.com',
      },
    });
    secondaryBranchId = secBranch.id;

    const pwdHash = await bcrypt.hash('Test@1234', 10);

    // 3. Roles
    const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
    const branchManagerRole = await prisma.role.findUnique({ where: { slug: 'branch_manager' } });
    const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });
    const studentRole = await prisma.role.findUnique({ where: { slug: 'student' } });

    // Grant students permissions to branch_manager for tests
    const studentPerms = await prisma.permission.findMany({
      where: { module: 'students' },
    });
    for (const p of studentPerms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: branchManagerRole!.id, permissionId: p.id } },
        update: {},
        create: { roleId: branchManagerRole!.id, permissionId: p.id },
      });
    }

    // 4. Users
    // Super admin login
    const superAdminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@vatsacademy.com', password: 'Admin@123!' });
    superAdminToken = superAdminRes.body.data.tokens.accessToken;
    superAdminUserId = superAdminRes.body.data.user.id;

    // Branch manager
    const bmUser = await prisma.user.upsert({
      where: { email: 'bm.student.test@vatsacademy.com' },
      update: { roleId: branchManagerRole!.id, branchId: bmBranchId, isActive: true },
      create: {
        firstName: 'Student',
        lastName: 'Manager',
        email: 'bm.student.test@vatsacademy.com',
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
      .send({ identifier: 'bm.student.test@vatsacademy.com', password: 'Test@1234' });
    branchManagerToken = bmRes.body.data.tokens.accessToken;

    // Counsellor user (without delete permission)
    const counsUser = await prisma.user.upsert({
      where: { email: 'counsellor.student.test@vatsacademy.com' },
      update: { roleId: counsellorRole!.id, branchId: hqBranchId, isActive: true },
      create: {
        firstName: 'Staff',
        lastName: 'Counsellor',
        email: 'counsellor.student.test@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: counsellorRole!.id,
        branchId: hqBranchId,
        isActive: true,
      },
    });
    counsellorUserId = counsUser.id;

    const counsRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'counsellor.student.test@vatsacademy.com', password: 'Test@1234' });
    counsellorToken = counsRes.body.data.tokens.accessToken;

    // Student User Account 1 (for linking test, matching HQ branch)
    const stUser1 = await prisma.user.upsert({
      where: { email: 'student1.portal@vatsacademy.com' },
      update: { roleId: studentRole!.id, branchId: hqBranchId, isActive: true },
      create: {
        firstName: 'Portal',
        lastName: 'StudentOne',
        email: 'student1.portal@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: studentRole!.id,
        branchId: hqBranchId,
        isActive: true,
      },
    });
    studentUserAccount1Id = stUser1.id;

    // Student User Account 2 (in Mumbai branch)
    const stUser2 = await prisma.user.upsert({
      where: { email: 'student2.portal@vatsacademy.com' },
      update: { roleId: studentRole!.id, branchId: secondaryBranchId, isActive: true },
      create: {
        firstName: 'Portal',
        lastName: 'StudentTwo',
        email: 'student2.portal@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: studentRole!.id,
        branchId: secondaryBranchId,
        isActive: true,
      },
    });
    studentUserAccount2Id = stUser2.id;

    // 5. Academic entities for Stage 6 integration tests
    const testUniv = await prisma.university.upsert({
      where: { code: 'ST-UNIV-01' },
      update: {},
      create: {
        name: 'State Technical University',
        code: 'ST-UNIV-01',
        type: 'state_university',
        country: 'India',
        state: 'Delhi',
      },
    });
    testUniversityId = testUniv.id;

    const testColl = await prisma.college.upsert({
      where: { code: 'ST-COLL-01' },
      update: {},
      create: {
        name: 'Institute of Advanced Engineering',
        code: 'ST-COLL-01',
        universityId: testUniv.id,
        city: 'Delhi',
        state: 'Delhi',
      },
    });
    testCollegeId = testColl.id;

    const testCourse = await prisma.course.upsert({
      where: { code: 'ST-BTECH-CSE' },
      update: {},
      create: {
        name: 'Bachelor of Technology in CSE',
        code: 'ST-BTECH-CSE',
        level: 'undergraduate',
        duration: 4,
        totalSemesters: 8,
      },
    });
    testCourseId = testCourse.id;

    const testSess = await prisma.academicSession.upsert({
      where: { code: 'ST-SESS-2627' },
      update: {},
      create: {
        name: 'Academic Year 2026-2027',
        code: 'ST-SESS-2627',
        year: 2026,
        startDate: new Date('2026-07-01'),
        endDate: new Date('2027-06-30'),
      },
    });
    testSessionId = testSess.id;

    let testIntk = await prisma.intake.findFirst({
      where: { code: 'ST-JUL26', academicSessionId: testSess.id },
    });
    if (!testIntk) {
      testIntk = await prisma.intake.create({
        data: {
          name: 'July 2026 Batch',
          code: 'ST-JUL26',
          academicSessionId: testSess.id,
          courseId: testCourse.id,
          startDate: new Date('2026-07-01'),
          admissionStartDate: new Date('2026-05-01'),
          admissionEndDate: new Date('2026-07-31'),
          status: 'open',
        },
      });
    }
    testIntakeId = testIntk.id;
  });

  // ══════════════════════════════════════════════════════════
  //  1. CONCURRENCY-SAFE STUDENT CODE GENERATION & CREATION
  // ══════════════════════════════════════════════════════════
  describe('1. Concurrency-Safe Student Code & Creation', () => {
    it('1.1 should create student with atomic code and nested addresses/guardians', async () => {
      const uniquePhone = `98${Date.now().toString().slice(-8)}`;

      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Aarav',
          lastName: 'Sharma',
          email: 'aarav.sharma@example.com',
          phone: uniquePhone,
          alternatePhone: '+91-9123456789',
          gender: 'male',
          dateOfBirth: '2004-05-15',
          bloodGroup: 'B+',
          category: 'General',
          branchId: hqBranchId,
          addresses: [
            {
              type: 'permanent',
              addressLine1: 'Flat 402, Lotus Towers',
              city: 'New Delhi',
              state: 'Delhi',
              pincode: '110001',
              isPrimary: true,
            },
            {
              type: 'correspondence',
              addressLine1: 'Hostel 3, North Campus',
              city: 'New Delhi',
              state: 'Delhi',
              pincode: '110007',
              isPrimary: true,
            },
          ],
          guardians: [
            {
              name: 'Rajesh Sharma',
              relationship: 'father',
              phone: '+91-9876543210',
              email: 'rajesh.sharma@example.com',
              occupation: 'Business',
              annualIncome: '12 LPA',
              isEmergencyContact: true,
            },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.studentCode).toMatch(/^VAT-\d{4}-HQ-\d{4}$/);
      expect(res.body.data.firstName).toBe('Aarav');
      expect(res.body.data.status).toBe('registered');
      expect(res.body.data.isActive).toBe(true);
      expect(res.body.data.addresses.length).toBe(2);
      expect(res.body.data.guardians.length).toBe(1);

      createdStudentId = res.body.data.id;
      createdStudentCode = res.body.data.studentCode;
      testAddressId = res.body.data.addresses[0].id;
      testGuardianId = res.body.data.guardians[0].id;
    });

    it('1.2 should generate sequential student codes on concurrent requests', async () => {
      const p1 = `91${Date.now().toString().slice(-8)}`;
      const p2 = `92${Date.now().toString().slice(-8)}`;

      const [res1, res2] = await Promise.all([
        request(app)
          .post('/api/v1/students')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            firstName: 'Parallel',
            lastName: 'One',
            phone: p1,
            branchId: hqBranchId,
          }),
        request(app)
          .post('/api/v1/students')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            firstName: 'Parallel',
            lastName: 'Two',
            phone: p2,
            branchId: hqBranchId,
          }),
      ]);

      expect(res1.status).toBe(201);
      expect(res2.status).toBe(201);
      expect(res1.body.data.studentCode).not.toBe(res2.body.data.studentCode);

      // Verify both match code structure
      expect(res1.body.data.studentCode).toMatch(/^VAT-\d{4}-HQ-\d{4}$/);
      expect(res2.body.data.studentCode).toMatch(/^VAT-\d{4}-HQ-\d{4}$/);
    });

    it('1.3 should reject duplicate phone in the same branch with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Duplicate',
          lastName: 'Student',
          phone: '9876543210',
          branchId: hqBranchId,
        });

      // First time create or check conflict
      if (res.status === 201) {
        const dupRes = await request(app)
          .post('/api/v1/students')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            firstName: 'Duplicate',
            lastName: 'Student2',
            phone: '9876543210',
            branchId: hqBranchId,
          });
        expect(dupRes.status).toBe(409);
        expect(dupRes.body.message).toMatch(/already registered/i);
      } else {
        expect(res.status).toBe(409);
      }
    });

    it('1.4 should reject creation with invalid validation fields (422)', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'A', // min 2 chars
          phone: '123', // min 7 chars
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('1.5 should create a student in secondary branch for isolation tests', async () => {
      const secPhone = `93${Date.now().toString().slice(-8)}`;
      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Rohan',
          lastName: 'Mehta',
          phone: secPhone,
          branchId: secondaryBranchId,
        });

      expect(res.status).toBe(201);
      secondaryStudentId = res.body.data.id;
    });
  });

  // ══════════════════════════════════════════════════════════
  //  2. LISTING, SEARCH, FILTER & MULTI-BRANCH ISOLATION
  // ══════════════════════════════════════════════════════════
  describe('2. Listing, Search & Multi-Branch Scoping', () => {
    it('2.1 Super Admin lists students with pagination meta', async () => {
      const res = await request(app)
        .get('/api/v1/students?page=1&limit=10')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
      expect(res.body.meta).toHaveProperty('total');
      expect(res.body.meta).toHaveProperty('page');
    });

    it('2.2 searches students by studentCode or name', async () => {
      const res = await request(app)
        .get(`/api/v1/students?search=${createdStudentCode}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe(createdStudentId);
    });

    it('2.3 filters students by status and gender', async () => {
      const res = await request(app)
        .get('/api/v1/students?status=registered&gender=male')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      res.body.data.forEach((s: any) => {
        expect(s.status).toBe('registered');
        expect(s.gender).toBe('male');
      });
    });

    it('2.4 MULTI-BRANCH ISOLATION: Branch Manager does not see students from other branches', async () => {
      const res = await request(app)
        .get('/api/v1/students')
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      const studentIds = res.body.data.map((s: any) => s.id);
      // Branch manager is only assigned to bmBranchId, not HQ or secondary branch
      expect(studentIds).not.toContain(secondaryStudentId);
      expect(studentIds).not.toContain(createdStudentId);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  3. DETAILS & CROSS-BRANCH IDOR PROTECTION
  // ══════════════════════════════════════════════════════════
  describe('3. Student Details & IDOR Protection', () => {
    it('3.1 Super Admin retrieves 360-degree student details', async () => {
      const res = await request(app)
        .get(`/api/v1/students/${createdStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdStudentId);
      expect(res.body.data.addresses).toBeDefined();
      expect(res.body.data.guardians).toBeDefined();
      expect(res.body.data.academicHistory).toBeDefined();
      expect(res.body.data.documents).toBeDefined();
      expect(res.body.data.notes).toBeDefined();
    });

    it('3.2 CROSS-BRANCH IDOR: Branch Manager cannot access student in unauthorized branch', async () => {
      const res = await request(app)
        .get(`/api/v1/students/${secondaryStudentId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/cross-branch violation/i);
    });

    it('3.3 returns 404 for non-existent student ID', async () => {
      const res = await request(app)
        .get('/api/v1/students/cuidnonexistent999')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  4. PROFILE UPDATE & STATUS LIFECYCLE
  // ══════════════════════════════════════════════════════════
  describe('4. Profile Update & Status Lifecycle', () => {
    it('4.1 updates student profile fields', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          lastName: 'Sharma-Verma',
          bloodGroup: 'AB+',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.lastName).toBe('Sharma-Verma');
      expect(res.body.data.bloodGroup).toBe('AB+');
    });

    it('4.2 valid status transition: registered -> admitted', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'admitted',
          reason: 'Application verified and seat allocated',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('admitted');
      expect(res.body.data.isActive).toBe(true);
    });

    it('4.3 valid status transition: admitted -> enrolled', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'enrolled',
          reason: 'Tuition fees cleared',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('enrolled');
      expect(res.body.data.isActive).toBe(true);
    });

    it('4.4 invalid status transition: enrolled -> registered rejected with 400', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'registered',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid status transition/i);
    });

    it('4.5 transition to inactive sets isActive to false', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'inactive',
          reason: 'Student requested withdrawal',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('inactive');
      expect(res.body.data.isActive).toBe(false);
    });

    it('4.6 transition back from inactive to registered sets isActive to true', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'registered',
          reason: 'Re-admission application',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('registered');
      expect(res.body.data.isActive).toBe(true);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  5. ADDRESS INTEGRITY & ATOMIC PRIMARY RULES
  // ══════════════════════════════════════════════════════════
  describe('5. Address Integrity & Primary Exclusivity', () => {
    let secondPermanentAddressId: string;

    it('5.1 adds a second permanent address set as isPrimary: true', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${createdStudentId}/addresses`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          type: 'permanent',
          addressLine1: 'B-12, Sector 15',
          city: 'Noida',
          state: 'Uttar Pradesh',
          pincode: '201301',
          isPrimary: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.isPrimary).toBe(true);
      secondPermanentAddressId = res.body.data.id;

      // Verify that the first permanent address is no longer primary
      const firstAddr = await prisma.studentAddress.findUnique({ where: { id: testAddressId } });
      expect(firstAddr?.isPrimary).toBe(false);
    });

    it('5.2 updates address details', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/addresses/${secondPermanentAddressId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          addressLine2: 'Near Metro Station',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.addressLine2).toBe('Near Metro Station');
    });

    it('5.3 deletes address', async () => {
      const res = await request(app)
        .delete(`/api/v1/students/${createdStudentId}/addresses/${secondPermanentAddressId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      const deleted = await prisma.studentAddress.findUnique({ where: { id: secondPermanentAddressId } });
      expect(deleted).toBeNull();
    });
  });

  // ══════════════════════════════════════════════════════════
  //  6. GUARDIAN & ACADEMIC HISTORY SUB-RESOURCES
  // ══════════════════════════════════════════════════════════
  describe('6. Guardian & Academic History Sub-Resources', () => {
    it('6.1 updates guardian details', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/guardians/${testGuardianId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          annualIncome: '15 LPA',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.annualIncome).toBe('15 LPA');
    });

    it('6.2 adds academic qualification record', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${createdStudentId}/academic-history`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          level: '12th',
          institution: 'Delhi Public School, R.K. Puram',
          boardOrUniversity: 'CBSE',
          streamOrMajor: 'PCM with Computer Science',
          yearOfPassing: 2022,
          percentageOrCgpa: '94.6%',
          rollNumber: 'CBSE-2022-876543',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.level).toBe('12th');
      expect(res.body.data.yearOfPassing).toBe(2022);
      testHistoryId = res.body.data.id;
    });

    it('6.3 updates academic record', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/academic-history/${testHistoryId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          percentageOrCgpa: '95.2%',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.percentageOrCgpa).toBe('95.2%');
    });
  });

  // ══════════════════════════════════════════════════════════
  //  7. DOCUMENTS METADATA & VERIFICATION WORKFLOW
  // ══════════════════════════════════════════════════════════
  describe('7. Document Upload & Verification Workflow', () => {
    it('7.1 registers student document metadata', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${createdStudentId}/documents`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: '12th_Marksheet.pdf',
          type: 'twelfth_marksheet',
          filePath: 'uploads/documents/mock_12th_marksheet.pdf',
          mimeType: 'application/pdf',
          size: 1048576,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('12th_Marksheet.pdf');
      expect(res.body.data.status).toBe('uploaded');
      testDocId = res.body.data.id;
    });

    it('7.2 rejects document verification if rejected without a rejection reason (422)', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/documents/${testDocId}/verify`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'rejected',
        });

      expect(res.status).toBe(422);
      expect(res.body.message).toBe('Validation failed');
    });

    it('7.3 rejects document verification with valid reason and records verifier attribution', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/documents/${testDocId}/verify`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'rejected',
          rejectionReason: 'Blurred copy, roll number is unreadable',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('rejected');
      expect(res.body.data.rejectionReason).toBe('Blurred copy, roll number is unreadable');
      expect(res.body.data.verifiedById).toBe(superAdminUserId);
      expect(res.body.data.verifiedAt).not.toBeNull();
    });

    it('7.4 verifies document status to verified', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/documents/${testDocId}/verify`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'verified',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('verified');
      expect(res.body.data.rejectionReason).toBeNull();
    });

    it('7.5 authenticated document download route validates branch authorization', async () => {
      // Branch manager on unauthorized branch gets 403 Forbidden
      const unauthRes = await request(app)
        .get(`/api/v1/students/${createdStudentId}/documents/${testDocId}/download`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(unauthRes.status).toBe(403);

      // Super Admin gets 200 OK
      const authRes = await request(app)
        .get(`/api/v1/students/${createdStudentId}/documents/${testDocId}/download`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(authRes.status).toBe(200);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  8. NOTES & COLLABORATION
  // ══════════════════════════════════════════════════════════
  describe('8. Student Notes', () => {
    it('8.1 creates a student note', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${createdStudentId}/notes`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          title: 'Initial Counselling Interaction',
          content: 'Student is keen on Computer Science and AI Engineering.',
          category: 'counselling',
          isPrivate: false,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Initial Counselling Interaction');
      expect(res.body.data.authorId).toBe(superAdminUserId);
      testNoteId = res.body.data.id;
    });

    it('8.2 lists student notes', async () => {
      const res = await request(app)
        .get(`/api/v1/students/${createdStudentId}/notes`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((n: any) => n.id === testNoteId)).toBe(true);
    });

    it('8.3 updates student note', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/notes/${testNoteId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          content: 'Updated: Student confirmed interest in B.Tech CSE.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.content).toBe('Updated: Student confirmed interest in B.Tech CSE.');
    });
  });

  // ══════════════════════════════════════════════════════════
  //  9. USER ACCOUNT LINKING
  // ══════════════════════════════════════════════════════════
  describe('9. Portal User Account Linking', () => {
    it('9.1 links an active student user account matching the same branch', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/link-user`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: studentUserAccount1Id,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.userId).toBe(studentUserAccount1Id);
      expect(res.body.data.user).toBeDefined();
    });

    it('9.2 rejects linking a user from a different branch with 403 Forbidden', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/link-user`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: studentUserAccount2Id, // Mumbai branch user
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/different branch/i);
    });

    it('9.3 unlinks student user account', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${createdStudentId}/link-user`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: null,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.userId).toBeNull();
    });
  });

  // ══════════════════════════════════════════════════════════
  //  10. SECURE EXPORT & FORMULA INJECTION PREVENTION
  // ══════════════════════════════════════════════════════════
  describe('10. Secure Export & CSV Formula Injection Protection', () => {
    it('10.1 creates a student with formula characters to test injection sanitization', async () => {
      const formulaPhone = `94${Date.now().toString().slice(-8)}`;
      await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: '=HYPERLINK("http://evil.com")',
          lastName: '+cmd|"/C calc"!A0',
          phone: formulaPhone,
          branchId: hqBranchId,
        });
    });

    it('10.2 exports students as CSV with escaped formula characters', async () => {
      const res = await request(app)
        .get('/api/v1/students/export')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.header['content-type']).toMatch(/text\/csv/);
      expect(res.text).toContain('Student Code,First Name,Last Name');

      // Verify formula characters are escaped with a leading single quote (')
      expect(res.text).toContain("'=HYPERLINK");
      expect(res.text).toContain("'+cmd");
    });

    it('10.3 Branch Manager export is strictly branch-scoped', async () => {
      const res = await request(app)
        .get('/api/v1/students/export')
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      // Secondary branch students should NOT appear in Branch Manager's export
      expect(res.text).not.toContain(secondaryStudentId);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  11. SOFT DELETION & AUDIT LOGS
  // ══════════════════════════════════════════════════════════
  describe('11. Soft Deletion & Audit Logging', () => {
    it('11.1 soft-deletes a student', async () => {
      const res = await request(app)
        .delete(`/api/v1/students/${createdStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify soft deletion in database
      const studentInDb = await prisma.student.findUnique({ where: { id: createdStudentId } });
      expect(studentInDb?.deletedAt).not.toBeNull();
      expect(studentInDb?.isActive).toBe(false);
    });

    it('11.2 returns 404 when querying soft-deleted student by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/students/${createdStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
    });

    it('11.3 verifies in-transaction audit log entries exist in MySQL', async () => {
      const auditEntries = await prisma.auditLog.findMany({
        where: { module: 'students' },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      expect(auditEntries.length).toBeGreaterThanOrEqual(1);
      const actions = auditEntries.map((a) => a.action);
      expect(actions).toContain('STUDENT_CREATE');
      expect(actions).toContain('STUDENT_STATUS_UPDATE');
      expect(actions).toContain('STUDENT_DELETE');
    });
  });

  // ══════════════════════════════════════════════════════════
  //  12. UNAUTHENTICATED & FORBIDDEN ACCESS
  // ══════════════════════════════════════════════════════════
  describe('12. Unauthenticated Requests', () => {
    it('12.1 rejects unauthenticated request with 401 Unauthorized', async () => {
      const res = await request(app).get('/api/v1/students');
      expect(res.status).toBe(401);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  13. STAGE 5 ACADEMIC INTEGRATION & EXTENDED FIELDS
  // ══════════════════════════════════════════════════════════
  describe('13. Stage 5 Academic Integration & Extended Student Registration', () => {
    it('13.1 creates student with full Stage 5 academic linkages and extended guardian/history fields', async () => {
      const phone = `97${Date.now().toString().slice(-8)}`;

      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Vikram',
          lastName: 'Singhania',
          email: 'vikram.singhania@example.com',
          phone,
          gender: 'male',
          dateOfBirth: '2003-08-20',
          photoUrl: 'https://cdn.example.com/photos/vikram.jpg',
          admissionDate: '2026-07-15',
          branchId: hqBranchId,
          universityId: testUniversityId,
          collegeId: testCollegeId,
          courseId: testCourseId,
          academicSessionId: testSessionId,
          intakeId: testIntakeId,
          guardians: [
            {
              name: 'Sanjay Singhania',
              relationship: 'father',
              phone: '+91-9811223344',
              address: 'Civil Lines, North Delhi',
              isPrimary: true,
              isEmergencyContact: true,
            },
          ],
          academicHistory: [
            {
              level: '12th',
              institution: 'Delhi Public School',
              boardOrUniversity: 'CBSE',
              subjects: 'Physics, Chemistry, Mathematics, English, Computer Science',
              yearOfPassing: 2022,
              percentageOrCgpa: '92.4%',
            },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.universityId).toBe(testUniversityId);
      expect(res.body.data.collegeId).toBe(testCollegeId);
      expect(res.body.data.courseId).toBe(testCourseId);
      expect(res.body.data.admissionBranchId).toBe(hqBranchId);
      expect(res.body.data.photoUrl).toBe('https://cdn.example.com/photos/vikram.jpg');
      expect(res.body.data.guardians[0].address).toBe('Civil Lines, North Delhi');
      expect(res.body.data.guardians[0].isPrimary).toBe(true);
      expect(res.body.data.academicHistory[0].subjects).toBe(
        'Physics, Chemistry, Mathematics, English, Computer Science',
      );

      academicStudentId = res.body.data.id;
    });

    it('13.2 retrieves student details with populated academic relations', async () => {
      const res = await request(app)
        .get(`/api/v1/students/${academicStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.university).toBeDefined();
      expect(res.body.data.university.name).toBe('State Technical University');
      expect(res.body.data.college).toBeDefined();
      expect(res.body.data.college.name).toBe('Institute of Advanced Engineering');
      expect(res.body.data.course).toBeDefined();
      expect(res.body.data.course.name).toBe('Bachelor of Technology in CSE');
      expect(res.body.data.academicSession).toBeDefined();
      expect(res.body.data.academicSession.name).toBe('Academic Year 2026-2027');
    });

    it('13.3 rejects student registration if specified university does not exist', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Invalid',
          lastName: 'University',
          phone: `96${Date.now().toString().slice(-8)}`,
          branchId: hqBranchId,
          universityId: 'cuidnonexistentuniv999',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/specified university does not exist/i);
    });

    it('13.4 filters students by academic courseId', async () => {
      const res = await request(app)
        .get(`/api/v1/students?courseId=${testCourseId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      res.body.data.forEach((s: any) => {
        expect(s.courseId).toBe(testCourseId);
      });
    });

    it('13.5 enforces primary guardian exclusivity when adding second primary guardian', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${academicStudentId}/guardians`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Meena Singhania',
          relationship: 'mother',
          phone: '+91-9811223355',
          isPrimary: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.isPrimary).toBe(true);

      // Verify guardians of student: exactly one is primary
      const guardians = await prisma.studentGuardian.findMany({
        where: { studentId: academicStudentId },
      });
      const primaryCount = guardians.filter((g) => g.isPrimary).length;
      expect(primaryCount).toBe(1);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  14. STUDENT BRANCH TRANSFERS
  // ══════════════════════════════════════════════════════════
  describe('14. Student Branch Transfers & Historical Audit', () => {
    it('14.1 transfers student from HQ to Mumbai branch with immutable audit record', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${academicStudentId}/transfer`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          toBranchId: secondaryBranchId,
          reason: 'Family relocated to Mumbai campus for semester continuation',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('transferRecord');
      expect(res.body.data).toHaveProperty('student');

      // Verify student's current branch is updated to secondary branch
      expect(res.body.data.student.branchId).toBe(secondaryBranchId);
      expect(res.body.data.student.status).toBe('transferred');

      // Verify origin admission branch remains unchanged
      expect(res.body.data.student.admissionBranchId).toBe(hqBranchId);

      // Verify immutable transfer record
      expect(res.body.data.transferRecord.fromBranchId).toBe(hqBranchId);
      expect(res.body.data.transferRecord.toBranchId).toBe(secondaryBranchId);
      expect(res.body.data.transferRecord.transferredById).toBe(superAdminUserId);
      expect(res.body.data.transferRecord.status).toBe('completed');
    });

    it('14.2 fetches complete branch transfer history for student', async () => {
      const res = await request(app)
        .get(`/api/v1/students/${academicStudentId}/transfer-history`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);

      const latestTransfer = res.body.data[0];
      expect(latestTransfer.fromBranch.id).toBe(hqBranchId);
      expect(latestTransfer.toBranch.id).toBe(secondaryBranchId);
      expect(latestTransfer.transferredBy.id).toBe(superAdminUserId);
      expect(latestTransfer.reason).toMatch(/family relocated/i);
    });

    it('14.3 rejects transfer if student is already in target branch (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${academicStudentId}/transfer`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          toBranchId: secondaryBranchId,
          reason: 'Attempt duplicate transfer to same branch',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/already in the specified branch/i);
    });

    it('14.4 rejects transfer to non-existent branch with 400 Bad Request', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${academicStudentId}/transfer`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          toBranchId: 'cuidnonexistentbranch999',
          reason: 'Transfer to non-existent branch',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/target branch does not exist/i);
    });

    it('14.5 rejects transfer missing required reason with 422', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${academicStudentId}/transfer`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          toBranchId: hqBranchId,
        });

      expect(res.status).toBe(422);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  15. SOFT DELETION & RESTORE WORKFLOW
  // ══════════════════════════════════════════════════════════
  describe('15. Soft Deletion & Restore Workflow', () => {
    let restoreStudentId: string;

    beforeAll(async () => {
      // Create dedicated student for restore test
      const phone = `95${Date.now().toString().slice(-8)}`;
      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Restorable',
          lastName: 'Candidate',
          phone,
          branchId: hqBranchId,
        });
      restoreStudentId = res.body.data.id;
    });

    it('15.1 soft-deletes candidate student and confirms exclusion from regular queries', async () => {
      const delRes = await request(app)
        .delete(`/api/v1/students/${restoreStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(delRes.status).toBe(200);

      const getRes = await request(app)
        .get(`/api/v1/students/${restoreStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(getRes.status).toBe(404);
    });

    it('15.2 restores soft-deleted student via POST /:id/restore', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${restoreStudentId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.deletedAt).toBeNull();
      expect(res.body.data.isActive).toBe(true);

      // Verify student is now queryable again
      const getRes = await request(app)
        .get(`/api/v1/students/${restoreStudentId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.id).toBe(restoreStudentId);
    });

    it('15.3 rejects restore request on an already active student with 400', async () => {
      const res = await request(app)
        .post(`/api/v1/students/${restoreStudentId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/student is not deleted/i);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  16. STUDENT DASHBOARD METRICS
  // ══════════════════════════════════════════════════════════
  describe('16. Student Dashboard Metrics', () => {
    it('16.1 Super Admin retrieves global student dashboard aggregates', async () => {
      const res = await request(app)
        .get('/api/v1/students/dashboard')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('total');
      expect(res.body.data).toHaveProperty('active');
      expect(res.body.data).toHaveProperty('inactive');
      expect(res.body.data).toHaveProperty('suspended');
      expect(res.body.data).toHaveProperty('completed');
      expect(res.body.data.total).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(res.body.data.branchDistribution)).toBe(true);
      expect(Array.isArray(res.body.data.courseDistribution)).toBe(true);
      expect(Array.isArray(res.body.data.recentStudents)).toBe(true);
    });

    it('16.2 Branch Manager retrieves dashboard metrics scoped strictly to assigned branch', async () => {
      const res = await request(app)
        .get('/api/v1/students/dashboard')
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify that branch manager's branch distribution only includes bmBranchId
      const branchIds = res.body.data.branchDistribution.map((b: any) => b.branchId);
      expect(branchIds.every((id: string) => id === bmBranchId)).toBe(true);
    });
  });

  // ══════════════════════════════════════════════════════════
  //  17. EXTENDED LIFECYCLE STATE MACHINE
  // ══════════════════════════════════════════════════════════
  describe('17. Extended Lifecycle State Machine', () => {
    let lifecycleStudentId: string;

    beforeAll(async () => {
      const phone = `90${Date.now().toString().slice(-8)}`;
      const res = await request(app)
        .post('/api/v1/students')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'State',
          lastName: 'Lifecycle',
          phone,
          branchId: hqBranchId,
        });
      lifecycleStudentId = res.body.data.id;
    });

    it('17.1 valid transition: registered -> active', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${lifecycleStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'active', reason: 'Verification complete' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('active');
      expect(res.body.data.isActive).toBe(true);
    });

    it('17.2 valid transition: active -> suspended', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${lifecycleStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'suspended', reason: 'Disciplinary review' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('suspended');
      expect(res.body.data.isActive).toBe(false);
    });

    it('17.3 valid transition: suspended -> active', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${lifecycleStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'active', reason: 'Reinstated after review' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('active');
      expect(res.body.data.isActive).toBe(true);
    });

    it('17.4 valid transition: active -> completed', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${lifecycleStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'completed', reason: 'Graduated' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('completed');
    });

    it('17.5 terminal state rejects further transitions (400)', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${lifecycleStudentId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'active', reason: 'Invalid attempt from terminal' });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid status transition/i);
    });
  });
});
