// ============================================================
//  tests/academics.test.ts
//  Comprehensive Integration Tests for the University & Course
//  Management Module (Stage 5)
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

const app = createApp();

describe('Stage 5 — University & Course Management Integration Tests', () => {
  let superAdminToken: string;
  let counsellorToken: string;
  let studentToken: string;

  let createdUniversityId: string;
  let createdUniversityCode: string;
  let createdCollegeId: string;
  let createdCollegeCode: string;
  let createdCourseId: string;
  let createdCourseCode: string;
  let createdSessionId: string;
  let createdSessionCode: string;
  let createdIntakeId: string;
  let universityOfferingId: string;
  let collegeOfferingId: string;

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

    // 2. Fetch roles
    const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
    const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });
    const studentRole = await prisma.role.findUnique({ where: { slug: 'student' } });

    const pwdHash = await bcrypt.hash('Test@1234', 10);

    // 3. Ensure counsellor test user
    await prisma.user.upsert({
      where: { email: 'counsellor.acad@vatsacademy.com' },
      update: { roleId: counsellorRole!.id, branchId: hq.id, isActive: true },
      create: {
        firstName: 'Counsellor',
        lastName: 'Academic',
        email: 'counsellor.acad@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: counsellorRole!.id,
        branchId: hq.id,
        isActive: true,
      },
    });

    // 4. Ensure student test user
    await prisma.user.upsert({
      where: { email: 'student.acad@vatsacademy.com' },
      update: { roleId: studentRole!.id, branchId: hq.id, isActive: true },
      create: {
        firstName: 'Student',
        lastName: 'Academic',
        email: 'student.acad@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: studentRole!.id,
        branchId: hq.id,
        isActive: true,
      },
    });

    // 5. Log in as Super Admin
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@vatsacademy.com', password: 'Admin@123!' });
    superAdminToken = adminRes.body.data.tokens.accessToken;

    // 6. Log in as Counsellor
    const counsRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'counsellor.acad@vatsacademy.com', password: 'Test@1234' });
    counsellorToken = counsRes.body.data.tokens.accessToken;

    // 7. Log in as Student
    const studRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'student.acad@vatsacademy.com', password: 'Test@1234' });
    studentToken = studRes.body.data.tokens.accessToken;
  });

  afterAll(async () => {
    // Clean up created entities safely
    if (createdIntakeId) {
      await prisma.intake.deleteMany({ where: { id: createdIntakeId } });
    }
    if (createdSessionId) {
      await prisma.academicSession.deleteMany({ where: { id: createdSessionId } });
    }
    if (createdCourseId) {
      await prisma.universityCourse.deleteMany({ where: { courseId: createdCourseId } });
      await prisma.collegeCourse.deleteMany({ where: { courseId: createdCourseId } });
      await prisma.course.deleteMany({ where: { id: createdCourseId } });
    }
    if (createdCollegeId) {
      await prisma.college.deleteMany({ where: { id: createdCollegeId } });
    }
    if (createdUniversityId) {
      await prisma.university.deleteMany({ where: { id: createdUniversityId } });
    }
  });

  // ════════════════════════════════════════════════════════════
  // 1. UNIVERSITIES MANAGEMENT TESTS
  // ════════════════════════════════════════════════════════════
  describe('1. Universities Management (/api/v1/universities)', () => {
    it('1.1 should create a new university as Super Admin', async () => {
      const code = `TEST_UNI_${Date.now()}`;
      const res = await request(app)
        .post('/api/v1/universities')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Delhi Technological University',
          code,
          type: 'state',
          email: 'info@dtu.ac.in',
          phone: '+91-1127871018',
          website: 'https://dtu.ac.in',
          city: 'New Delhi',
          state: 'Delhi',
          country: 'India',
          accreditation: { naac: 'A', nirf: 35 },
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toBe(code);
      expect(res.body.data.type).toBe('state');

      createdUniversityId = res.body.data.id;
      createdUniversityCode = code;
    });

    it('1.2 should reject duplicate university code with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/universities')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Another DTU',
          code: createdUniversityCode,
          type: 'private',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('1.3 should reject invalid validation inputs with 422', async () => {
      const res = await request(app)
        .post('/api/v1/universities')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'A', // too short
          code: 'INVALID CODE WITH SPACES',
          email: 'not-an-email',
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('1.4 should list universities with pagination as Counsellor', async () => {
      const res = await request(app)
        .get('/api/v1/universities?page=1&limit=10')
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('1.5 should filter universities by type and search', async () => {
      const res = await request(app)
        .get(`/api/v1/universities?type=state&search=${createdUniversityCode}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].code).toBe(createdUniversityCode);
    });

    it('1.6 should get university details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/universities/${createdUniversityId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdUniversityId);
      expect(res.body.data._count).toBeDefined();
    });

    it('1.7 should return 404 for non-existent university ID', async () => {
      const res = await request(app)
        .get('/api/v1/universities/non_existent_uni_id')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
    });

    it('1.8 should update university details as Super Admin', async () => {
      const res = await request(app)
        .patch(`/api/v1/universities/${createdUniversityId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Delhi Technological University (Updated)',
          city: 'Delhi Rohini',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Delhi Technological University (Updated)');
      expect(res.body.data.city).toBe('Delhi Rohini');
    });

    it('1.9 should deny university creation to non-admin roles (403)', async () => {
      const res = await request(app)
        .post('/api/v1/universities')
        .set('Authorization', `Bearer ${counsellorToken}`)
        .send({
          name: 'Unauthorized Uni',
          code: `UNAUTH_${Date.now()}`,
        });

      expect(res.status).toBe(403);
    });

    it('1.10 should soft-delete a university', async () => {
      const res = await request(app)
        .delete(`/api/v1/universities/${createdUniversityId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.deletedAt).toBeDefined();

      // Ensure excluded from standard listing
      const listRes = await request(app)
        .get(`/api/v1/universities?search=${createdUniversityCode}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(listRes.body.data.length).toBe(0);
    });

    it('1.11 should restore a soft-deleted university', async () => {
      const res = await request(app)
        .post(`/api/v1/universities/${createdUniversityId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.deletedAt).toBeNull();
      expect(res.body.data.isActive).toBe(true);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 2. COLLEGES MANAGEMENT TESTS
  // ════════════════════════════════════════════════════════════
  describe('2. Colleges Management (/api/v1/colleges)', () => {
    it('2.1 should create a new college affiliated to the university', async () => {
      const code = `TEST_COL_${Date.now()}`;
      const res = await request(app)
        .post('/api/v1/colleges')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Delhi College of Engineering',
          code,
          universityId: createdUniversityId,
          collegeType: 'constituent',
          city: 'Delhi',
          state: 'Delhi',
          email: 'dce@dtu.ac.in',
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toBe(code);
      expect(res.body.data.universityId).toBe(createdUniversityId);

      createdCollegeId = res.body.data.id;
      createdCollegeCode = code;
    });

    it('2.2 should reject duplicate college code with 409', async () => {
      const res = await request(app)
        .post('/api/v1/colleges')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Duplicate College',
          code: createdCollegeCode,
          universityId: createdUniversityId,
        });

      expect(res.status).toBe(409);
    });

    it('2.3 should reject college creation if parent university does not exist (404)', async () => {
      const res = await request(app)
        .post('/api/v1/colleges')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Orphan College',
          code: `ORPHAN_${Date.now()}`,
          universityId: 'non_existent_uni_123',
        });

      expect(res.status).toBe(404);
    });

    it('2.4 should list colleges with university filter', async () => {
      const res = await request(app)
        .get(`/api/v1/colleges?universityId=${createdUniversityId}`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].university.id).toBe(createdUniversityId);
    });

    it('2.5 should list colleges under university endpoint', async () => {
      const res = await request(app)
        .get(`/api/v1/universities/${createdUniversityId}/colleges`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('2.6 should get college details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/colleges/${createdCollegeId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdCollegeId);
      expect(res.body.data.university.code).toBe(createdUniversityCode);
    });

    it('2.7 should update college details', async () => {
      const res = await request(app)
        .patch(`/api/v1/colleges/${createdCollegeId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Delhi College of Engineering — Main Campus',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Delhi College of Engineering — Main Campus');
    });

    it('2.8 should soft-delete and restore a college', async () => {
      const delRes = await request(app)
        .delete(`/api/v1/colleges/${createdCollegeId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deletedAt).toBeDefined();

      const restRes = await request(app)
        .post(`/api/v1/colleges/${createdCollegeId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(restRes.status).toBe(200);
      expect(restRes.body.data.deletedAt).toBeNull();
    });
  });

  // ════════════════════════════════════════════════════════════
  // 3. COURSES & M:N MAPPINGS MANAGEMENT TESTS
  // ════════════════════════════════════════════════════════════
  describe('3. Courses & Offerings Management (/api/v1/courses)', () => {
    it('3.1 should create a master canonical course', async () => {
      const code = `TEST_CRS_${Date.now()}`;
      const res = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Bachelor of Technology in Computer Science',
          code,
          level: 'undergraduate',
          category: 'engineering',
          duration: 4,
          durationUnit: 'years',
          totalSemesters: 8,
          eligibilityCriteria: '10+2 with PCM minimum 60%',
          description: 'Comprehensive program covering systems, software, and AI',
          fees: 150000,
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toBe(code);
      expect(res.body.data.level).toBe('undergraduate');

      createdCourseId = res.body.data.id;
      createdCourseCode = code;
    });

    it('3.2 should reject duplicate course code with 409', async () => {
      const res = await request(app)
        .post('/api/v1/courses')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Duplicate Course',
          code: createdCourseCode,
        });

      expect(res.status).toBe(409);
    });

    it('3.3 should list master courses with search and level filter', async () => {
      const res = await request(app)
        .get(`/api/v1/courses?level=undergraduate&search=${createdCourseCode}`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].code).toBe(createdCourseCode);
    });

    it('3.4 should get course details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/courses/${createdCourseId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdCourseId);
      expect(Array.isArray(res.body.data.universityCourses)).toBe(true);
      expect(Array.isArray(res.body.data.collegeCourses)).toBe(true);
    });

    it('3.5 should map course to a university with institution-specific fees', async () => {
      const res = await request(app)
        .post(`/api/v1/courses/${createdCourseId}/map-university`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          universityId: createdUniversityId,
          fees: 220000,
          duration: 4,
          durationUnit: 'years',
          eligibilityCriteria: 'CUET rank top 5%',
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.universityId).toBe(createdUniversityId);
      expect(Number(res.body.data.fees)).toBe(220000);

      universityOfferingId = res.body.data.id;
    });

    it('3.6 should map course to a college with custom college fees', async () => {
      const res = await request(app)
        .post(`/api/v1/courses/${createdCourseId}/map-college`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          collegeId: createdCollegeId,
          fees: 180000,
          duration: 4,
          durationUnit: 'years',
          eligibilityCriteria: 'DCE entrance test score',
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.collegeId).toBe(createdCollegeId);
      expect(Number(res.body.data.fees)).toBe(180000);

      collegeOfferingId = res.body.data.id;
    });

    it('3.7 should verify mapped course appears in university courses endpoint', async () => {
      const res = await request(app)
        .get(`/api/v1/universities/${createdUniversityId}/courses`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      const offering = res.body.data.find((o: any) => o.courseId === createdCourseId);
      expect(offering).toBeDefined();
      expect(Number(offering.fees)).toBe(220000);
    });

    it('3.8 should verify mapped course appears in college courses endpoint', async () => {
      const res = await request(app)
        .get(`/api/v1/colleges/${createdCollegeId}/courses`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      const offering = res.body.data.find((o: any) => o.courseId === createdCourseId);
      expect(offering).toBeDefined();
      expect(Number(offering.fees)).toBe(180000);
    });

    it('3.9 should remove an institution offering', async () => {
      const res = await request(app)
        .delete(`/api/v1/courses/offerings/${collegeOfferingId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify college courses endpoint no longer shows it
      const listRes = await request(app)
        .get(`/api/v1/colleges/${createdCollegeId}/courses`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      const found = listRes.body.data.find((o: any) => o.id === collegeOfferingId);
      expect(found).toBeUndefined();
    });

    it('3.10 should soft-delete and restore a master course', async () => {
      const delRes = await request(app)
        .delete(`/api/v1/courses/${createdCourseId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deletedAt).toBeDefined();

      const restRes = await request(app)
        .post(`/api/v1/courses/${createdCourseId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(restRes.status).toBe(200);
      expect(restRes.body.data.deletedAt).toBeNull();
    });
  });

  // ════════════════════════════════════════════════════════════
  // 4. ACADEMIC SESSIONS MANAGEMENT TESTS
  // ════════════════════════════════════════════════════════════
  describe('4. Academic Sessions Management (/api/v1/academic-sessions)', () => {
    it('4.1 should create a new academic session', async () => {
      const code = `TEST_SESS_${Date.now()}`;
      const res = await request(app)
        .post('/api/v1/academic-sessions')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Academic Year 2026-2027',
          code,
          year: 2026,
          startDate: '2026-07-01T00:00:00.000Z',
          endDate: '2027-06-30T00:00:00.000Z',
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe(code);
      expect(res.body.data.year).toBe(2026);

      createdSessionId = res.body.data.id;
      createdSessionCode = code;
    });

    it('4.2 should reject duplicate academic session code with 409', async () => {
      const res = await request(app)
        .post('/api/v1/academic-sessions')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Duplicate Session',
          code: createdSessionCode,
          year: 2026,
          startDate: '2026-07-01',
          endDate: '2027-06-30',
        });

      expect(res.status).toBe(409);
    });

    it('4.3 should reject session if endDate <= startDate (422)', async () => {
      const res = await request(app)
        .post('/api/v1/academic-sessions')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Inverted Session',
          code: `INV_${Date.now()}`,
          year: 2026,
          startDate: '2027-01-01',
          endDate: '2026-01-01', // Before start
        });

      expect(res.status).toBe(422);
    });

    it('4.4 should list academic sessions with year filter', async () => {
      const res = await request(app)
        .get('/api/v1/academic-sessions?year=2026')
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('4.5 should get session by ID with its intakes', async () => {
      const res = await request(app)
        .get(`/api/v1/academic-sessions/${createdSessionId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdSessionId);
      expect(Array.isArray(res.body.data.intakes)).toBe(true);
    });

    it('4.6 should update academic session details', async () => {
      const res = await request(app)
        .patch(`/api/v1/academic-sessions/${createdSessionId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Academic Year 2026-2027 (Revised)',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Academic Year 2026-2027 (Revised)');
    });

    it('4.7 should soft-delete and restore academic session', async () => {
      const delRes = await request(app)
        .delete(`/api/v1/academic-sessions/${createdSessionId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deletedAt).toBeDefined();

      const restRes = await request(app)
        .post(`/api/v1/academic-sessions/${createdSessionId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(restRes.status).toBe(200);
      expect(restRes.body.data.deletedAt).toBeNull();
    });
  });

  // ════════════════════════════════════════════════════════════
  // 5. INTAKES MANAGEMENT TESTS
  // ════════════════════════════════════════════════════════════
  describe('5. Intakes Management (/api/v1/intakes)', () => {
    it('5.1 should create a new intake under academic session', async () => {
      const code = `TEST_INTK_${Date.now()}`;
      const res = await request(app)
        .post('/api/v1/intakes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Fall 2026 Admissions Batch',
          code,
          academicSessionId: createdSessionId,
          courseId: createdCourseId,
          universityCourseId: universityOfferingId,
          startDate: '2026-08-01T00:00:00.000Z',
          admissionStartDate: '2026-05-01T00:00:00.000Z',
          admissionEndDate: '2026-07-15T00:00:00.000Z',
          capacity: 120,
          status: 'upcoming',
          isActive: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Fall 2026 Admissions Batch');
      expect(res.body.data.capacity).toBe(120);
      expect(res.body.data.status).toBe('upcoming');

      createdIntakeId = res.body.data.id;
    });

    it('5.2 should reject intake creation if session does not exist (404)', async () => {
      const res = await request(app)
        .post('/api/v1/intakes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Orphan Intake',
          academicSessionId: 'non_existent_sess_123',
          startDate: '2026-08-01',
        });

      expect(res.status).toBe(404);
    });

    it('5.3 should reject intake if admissionEndDate < admissionStartDate (422)', async () => {
      const res = await request(app)
        .post('/api/v1/intakes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Invalid Window Intake',
          academicSessionId: createdSessionId,
          startDate: '2026-08-01',
          admissionStartDate: '2026-07-01',
          admissionEndDate: '2026-06-01', // Before start
        });

      expect(res.status).toBe(422);
    });

    it('5.4 should list intakes with session and status filter', async () => {
      const res = await request(app)
        .get(`/api/v1/intakes?academicSessionId=${createdSessionId}&status=upcoming`)
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].id).toBe(createdIntakeId);
    });

    it('5.5 should get intake by ID with course & session details', async () => {
      const res = await request(app)
        .get(`/api/v1/intakes/${createdIntakeId}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(createdIntakeId);
      expect(res.body.data.academicSession.id).toBe(createdSessionId);
      expect(res.body.data.course.id).toBe(createdCourseId);
    });

    it('5.6 should transition intake status (upcoming -> open -> closed)', async () => {
      // Transition to open
      const openRes = await request(app)
        .patch(`/api/v1/intakes/${createdIntakeId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'open' });

      expect(openRes.status).toBe(200);
      expect(openRes.body.data.status).toBe('open');

      // Transition to closed
      const closeRes = await request(app)
        .patch(`/api/v1/intakes/${createdIntakeId}/status`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'closed' });

      expect(closeRes.status).toBe(200);
      expect(closeRes.body.data.status).toBe('closed');
    });

    it('5.7 should soft-delete and restore an intake', async () => {
      const delRes = await request(app)
        .delete(`/api/v1/intakes/${createdIntakeId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deletedAt).toBeDefined();

      const restRes = await request(app)
        .post(`/api/v1/intakes/${createdIntakeId}/restore`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(restRes.status).toBe(200);
      expect(restRes.body.data.deletedAt).toBeNull();
    });
  });

  // ════════════════════════════════════════════════════════════
  // 6. AUDIT LOGGING VERIFICATION
  // ════════════════════════════════════════════════════════════
  describe('6. Audit Logging Verification', () => {
    it('6.1 should verify audit logs generated for academic entities', async () => {
      const logs = await prisma.auditLog.findMany({
        where: {
          module: {
            in: ['universities', 'colleges', 'courses', 'academic-sessions', 'intakes'],
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      expect(logs.length).toBeGreaterThanOrEqual(5);
      const modulesLogged = new Set(logs.map((l) => l.module));
      expect(modulesLogged.has('universities') || modulesLogged.has('courses')).toBe(true);
    });
  });
});
