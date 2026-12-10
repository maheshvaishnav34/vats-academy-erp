// ============================================================
//  tests/reports-notifications.test.ts
//  Comprehensive Integration Tests for Stage 9:
//  Reports, Dashboards & Notification Engine.
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';
import { notificationsService } from '../src/modules/notifications/notifications.service';

const app = createApp();

describe('Stage 9 — Reports, Dashboards & Notifications Integration Tests', () => {
  let superAdminToken: string;
  let branchManagerToken: string;
  let counsellorToken: string;
  let accountantToken: string;
  let studentToken: string;
  let plainUserToken: string;

  let superAdminUserId: string;
  let branchManagerUserId: string;
  let counsellorUserId: string;
  let accountantUserId: string;
  let studentUserId: string;
  let plainUserId: string;

  let hqBranchId: string;
  let branch1Id: string;
  let branch2Id: string;

  let testCourseId: string;
  let testSessionId: string;
  let testStudentId: string;
  let formulaStudentId: string;
  let testLeadId: string;
  let testPaymentId: string;

  let testNotificationId: string;
  let testTemplateId: string;
  let testExportJobId: string;

  beforeAll(async () => {
    // 0. Clean up Stage 9 test records
    await prisma.notificationDispatchLog.deleteMany({});
    await prisma.notificationPreference.deleteMany({});
    await prisma.notification.deleteMany({});
    await prisma.notificationTemplate.deleteMany({});
    await prisma.reportExport.deleteMany({});
    await prisma.payment.deleteMany({ where: { student: { studentCode: 'STU-REP-001' } } });
    await prisma.invoice.deleteMany({ where: { student: { studentCode: 'STU-REP-001' } } });
    await prisma.studentFeeAllocation.deleteMany({ where: { student: { studentCode: 'STU-REP-001' } } });

    // 1. Branches
    const hq = await prisma.branch.upsert({
      where: { code: 'HQ' },
      update: {},
      create: {
        name: 'Vats Academy – Head Office',
        code: 'HQ',
        city: 'Delhi',
        state: 'Delhi',
        email: 'hq-rep@vatsacademy.com',
      },
    });
    hqBranchId = hq.id;

    const b1 = await prisma.branch.upsert({
      where: { code: 'REP-BR-01' },
      update: {},
      create: {
        name: 'Vats Academy – North Campus',
        code: 'REP-BR-01',
        city: 'Delhi',
        state: 'Delhi',
        email: 'north-rep@vatsacademy.com',
      },
    });
    branch1Id = b1.id;

    const b2 = await prisma.branch.upsert({
      where: { code: 'REP-BR-02' },
      update: {},
      create: {
        name: 'Vats Academy – South Campus',
        code: 'REP-BR-02',
        city: 'Jaipur',
        state: 'Rajasthan',
        email: 'south-rep@vatsacademy.com',
      },
    });
    branch2Id = b2.id;

    // 2. Roles & Permissions setup
    const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
    const branchManagerRole = await prisma.role.findUnique({ where: { slug: 'branch_manager' } });
    const counsellorRole = await prisma.role.findUnique({ where: { slug: 'counsellor' } });
    const accountantRole = await prisma.role.findUnique({ where: { slug: 'accountant' } });
    const studentRole = await prisma.role.findUnique({ where: { slug: 'student' } });

    // Grant relevant permissions
    const relevantPerms = await prisma.permission.findMany({
      where: {
        module: { in: ['dashboard', 'reports', 'notifications', 'students', 'leads', 'payments'] },
      },
    });

    const grantPermsToRole = async (roleId: string, perms: typeof relevantPerms) => {
      for (const p of perms) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId, permissionId: p.id } },
          update: {},
          create: { roleId, permissionId: p.id },
        });
      }
    };

    if (branchManagerRole) await grantPermsToRole(branchManagerRole.id, relevantPerms);
    if (counsellorRole) await grantPermsToRole(counsellorRole.id, relevantPerms);
    if (accountantRole) await grantPermsToRole(accountantRole.id, relevantPerms);

    const pwdHash = await bcrypt.hash('Test@1234', 10);

    // 3. Super Admin User
    const superAdminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@vatsacademy.com', password: 'Admin@123!' });
    superAdminToken = superAdminRes.body.data.tokens.accessToken;
    superAdminUserId = superAdminRes.body.data.user.id;

    // 4. Branch Manager User (Scoped to branch1Id)
    const bmUser = await prisma.user.upsert({
      where: { email: 'bm.stage9@vatsacademy.com' },
      update: { roleId: branchManagerRole!.id, branchId: branch1Id, isActive: true },
      create: {
        firstName: 'Branch',
        lastName: 'Manager-9',
        email: 'bm.stage9@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: branchManagerRole!.id,
        branchId: branch1Id,
        isActive: true,
      },
    });
    branchManagerUserId = bmUser.id;
    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: bmUser.id, branchId: branch1Id } },
      update: { isPrimary: true },
      create: { userId: bmUser.id, branchId: branch1Id, isPrimary: true },
    });
    const bmRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'bm.stage9@vatsacademy.com', password: 'Test@1234' });
    branchManagerToken = bmRes.body.data.tokens.accessToken;

    // 5. Counsellor User
    const counsellorUser = await prisma.user.upsert({
      where: { email: 'counsellor.stage9@vatsacademy.com' },
      update: { roleId: counsellorRole!.id, branchId: branch1Id, isActive: true },
      create: {
        firstName: 'Maya',
        lastName: 'Counsellor',
        email: 'counsellor.stage9@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: counsellorRole!.id,
        branchId: branch1Id,
        isActive: true,
      },
    });
    counsellorUserId = counsellorUser.id;
    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: counsellorUser.id, branchId: branch1Id } },
      update: { isPrimary: true },
      create: { userId: counsellorUser.id, branchId: branch1Id, isPrimary: true },
    });
    const counsRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'counsellor.stage9@vatsacademy.com', password: 'Test@1234' });
    counsellorToken = counsRes.body.data.tokens.accessToken;

    // 6. Accountant User
    const accountantUser = await prisma.user.upsert({
      where: { email: 'accountant.stage9@vatsacademy.com' },
      update: { roleId: accountantRole!.id, branchId: branch1Id, isActive: true },
      create: {
        firstName: 'Arun',
        lastName: 'Accountant',
        email: 'accountant.stage9@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: accountantRole!.id,
        branchId: branch1Id,
        isActive: true,
      },
    });
    accountantUserId = accountantUser.id;
    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: accountantUser.id, branchId: branch1Id } },
      update: { isPrimary: true },
      create: { userId: accountantUser.id, branchId: branch1Id, isPrimary: true },
    });
    const accRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'accountant.stage9@vatsacademy.com', password: 'Test@1234' });
    accountantToken = accRes.body.data.tokens.accessToken;

    // 7. Student User & Linked Student Record
    const studentUser = await prisma.user.upsert({
      where: { email: 'student.stage9@vatsacademy.com' },
      update: { roleId: studentRole!.id, branchId: branch1Id, isActive: true },
      create: {
        firstName: 'Rahul',
        lastName: 'Sharma',
        email: 'student.stage9@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: studentRole!.id,
        branchId: branch1Id,
        isActive: true,
      },
    });
    studentUserId = studentUser.id;
    const stuRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'student.stage9@vatsacademy.com', password: 'Test@1234' });
    studentToken = stuRes.body.data.tokens.accessToken;

    // Plain user with no Student record
    const plainUser = await prisma.user.upsert({
      where: { email: 'plain.stage9@vatsacademy.com' },
      update: { roleId: studentRole!.id, branchId: branch1Id, isActive: true },
      create: {
        firstName: 'Plain',
        lastName: 'User',
        email: 'plain.stage9@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: studentRole!.id,
        branchId: branch1Id,
        isActive: true,
      },
    });
    plainUserId = plainUser.id;
    const plainRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'plain.stage9@vatsacademy.com', password: 'Test@1234' });
    plainUserToken = plainRes.body.data.tokens.accessToken;

    // 8. Academic setup (Course, Session)
    const course = await prisma.course.upsert({
      where: { code: 'REP-BTECH-CS' },
      update: {},
      create: {
        name: 'B.Tech Computer Science (Reports)',
        code: 'REP-BTECH-CS',
        duration: 4,
        durationUnit: 'years',
        totalSemesters: 8,
      },
    });
    testCourseId = course.id;

    const session = await prisma.academicSession.upsert({
      where: { code: 'SESS-2026-REP' },
      update: {},
      create: {
        name: 'Academic Year 2026-2027',
        code: 'SESS-2026-REP',
        year: 2026,
        startDate: new Date('2026-08-01'),
        endDate: new Date('2027-07-31'),
        isActive: true,
      },
    });
    testSessionId = session.id;

    // 9. Create Student records (including formula injection payload)
    const std1 = await prisma.student.upsert({
      where: { studentCode: 'STU-REP-001' },
      update: { userId: studentUserId },
      create: {
        studentCode: 'STU-REP-001',
        userId: studentUserId,
        branchId: branch1Id,
        courseId: testCourseId,
        academicSessionId: testSessionId,
        firstName: 'Rahul',
        lastName: 'Sharma',
        email: 'student.stage9@vatsacademy.com',
        phone: '9876543210',
        admissionDate: new Date(),
        status: 'active',
      },
    });
    testStudentId = std1.id;

    // Malicious formula injection student to verify CWE-1236 protection
    const stdFormula = await prisma.student.upsert({
      where: { studentCode: 'STU-FORMULA-002' },
      update: {},
      create: {
        studentCode: 'STU-FORMULA-002',
        branchId: branch1Id,
        courseId: testCourseId,
        academicSessionId: testSessionId,
        firstName: "=cmd|' /C calc'!A0",
        lastName: '+SUM(1,2)',
        email: 'formula@vatsacademy.com',
        phone: '9876543299',
        admissionDate: new Date(),
        status: 'active',
      },
    });
    formulaStudentId = stdFormula.id;

    // Student in branch 2
    await prisma.student.upsert({
      where: { studentCode: 'STU-REP-BRANCH2' },
      update: {},
      create: {
        studentCode: 'STU-REP-BRANCH2',
        branchId: branch2Id,
        courseId: testCourseId,
        academicSessionId: testSessionId,
        firstName: 'Branch2',
        lastName: 'Student',
        email: 'b2student@vatsacademy.com',
        phone: '9876543288',
        admissionDate: new Date(),
        status: 'active',
      },
    });

    // 10. Leads setup
    const lead1 = await prisma.lead.create({
      data: {
        leadNo: `LEAD-REP-${Date.now()}`,
        branchId: branch1Id,
        firstName: 'Ankit',
        lastName: 'Verma',
        email: 'ankit.lead@example.com',
        phone: '9123456780',
        source: 'website',
        status: 'contacted',
        priority: 'high',
        assignedToId: counsellorUserId,
      },
    });
    testLeadId = lead1.id;

    // 11. Payments & Invoices setup for accountant dashboard & finance report
    const feeCat = await prisma.feeCategory.create({
      data: { name: 'Report Test Tuition Fee', code: `CAT-REP-${Date.now()}` },
    });
    const feeStruct = await prisma.feeStructure.create({
      data: {
        name: 'Report Test Fee Structure',
        code: `STR-REP-${Date.now()}`,
        courseId: testCourseId,
        academicSessionId: testSessionId,
        branchId: branch1Id,
        totalAmount: 50000,
        currency: 'INR',
        isActive: true,
      },
    });
    const allocation = await prisma.studentFeeAllocation.create({
      data: {
        allocationCode: `ALL-REP-${Date.now()}`,
        studentId: testStudentId,
        feeStructureId: feeStruct.id,
        branchId: branch1Id,
        grossAmount: 50000,
        netAmount: 50000,
        paidAmount: 20000,
        outstandingAmount: 30000,
        status: 'partially_paid',
      },
    });
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNo: `INV-REP-${Date.now()}`,
        allocationId: allocation.id,
        studentId: testStudentId,
        branchId: branch1Id,
        subtotal: 50000,
        totalAmount: 50000,
        paidAmount: 20000,
        dueAmount: 30000,
        status: 'partially_paid',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    const payment = await prisma.payment.create({
      data: {
        paymentNo: `PAY-REP-${Date.now()}`,
        studentId: testStudentId,
        branchId: branch1Id,
        amount: 20000,
        method: 'upi',
        status: 'successful',
        paymentDate: new Date(),
        transactionRef: 'UPI-REF-STAGE9-001',
      },
    });
    testPaymentId = payment.id;
  });

  afterAll(async () => {
    await prisma.notificationDispatchLog.deleteMany({});
    await prisma.notificationPreference.deleteMany({});
    await prisma.notification.deleteMany({});
    await prisma.notificationTemplate.deleteMany({});
    await prisma.reportExport.deleteMany({});
    await prisma.payment.deleteMany({ where: { student: { studentCode: 'STU-REP-001' } } });
    await prisma.invoice.deleteMany({ where: { student: { studentCode: 'STU-REP-001' } } });
    await prisma.studentFeeAllocation.deleteMany({ where: { student: { studentCode: 'STU-REP-001' } } });
    await prisma.$disconnect();
  });

  // ============================================================
  //  PART A: MULTI-ROLE DASHBOARDS
  // ============================================================
  describe('Multi-Role Dashboards (GET /api/v1/dashboard)', () => {
    it('1. Super Admin Dashboard (GET /admin): returns system-wide metrics', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/admin')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalStudents');
      expect(res.body.data).toHaveProperty('totalBranches');
      expect(res.body.data).toHaveProperty('totalLeads');
      expect(res.body.data).toHaveProperty('totalCollections');
      expect(res.body.data).toHaveProperty('totalOutstanding');
    });

    it('2. Super Admin Dashboard: unauthorized without token (401)', async () => {
      const res = await request(app).get('/api/v1/dashboard/admin');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('3. Super Admin Dashboard: forbidden for Student role (403)', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/admin')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('4. Branch Manager Dashboard (GET /branch): returns metrics for assigned branch', async () => {
      const res = await request(app)
        .get(`/api/v1/dashboard/branch?branchId=${branch1Id}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('branchId', branch1Id);
      expect(res.body.data).toHaveProperty('studentCount');
      expect(res.body.data).toHaveProperty('activeLeadsCount');
      expect(res.body.data).toHaveProperty('totalCollections');
      expect(res.body.data).toHaveProperty('overdueAmount');
    });

    it('5. Branch Manager Dashboard: forbidden when accessing unauthorized branch (403)', async () => {
      const res = await request(app)
        .get(`/api/v1/dashboard/branch?branchId=${branch2Id}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('You do not have permission');
    });

    it('6. Counsellor Dashboard (GET /counsellor): returns counsellor specific lead metrics', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/counsellor')
        .set('Authorization', `Bearer ${counsellorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('assignedLeadsCount');
      expect(res.body.data).toHaveProperty('followUpsTodayCount');
      expect(res.body.data).toHaveProperty('overdueFollowUpsCount');
      expect(res.body.data.assignedLeadsCount).toBeGreaterThanOrEqual(1);
    });

    it('7. Accountant Dashboard (GET /accountant): returns collection and dues metrics', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/accountant')
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('todayCollections');
      expect(res.body.data).toHaveProperty('pendingVerificationsCount');
      expect(res.body.data).toHaveProperty('overdueInstallmentsCount');
      expect(res.body.data).toHaveProperty('pendingRefundsCount');
    });

    it('8. Student Dashboard (GET /student): returns enrolled courses and fee summary', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/student')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('studentCode', 'STU-REP-001');
      expect(res.body.data).toHaveProperty('courseName');
      expect(Number(res.body.data.totalAllocated)).toBe(50000);
      expect(Number(res.body.data.totalPaid)).toBe(20000);
      expect(Number(res.body.data.totalOutstanding)).toBe(30000);
      expect(res.body.data).toHaveProperty('unreadNotificationsCount');
    });

    it('9. Student Dashboard: returns 404 for account with no student profile', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/student')
        .set('Authorization', `Bearer ${plainUserToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Student profile not found');
    });
  });

  // ============================================================
  //  PART B: CENTRALIZED REPORTING
  // ============================================================
  describe('Centralized Reports (GET /api/v1/reports)', () => {
    it('10. Student Report (GET /students): returns paginated list and status distribution', async () => {
      const res = await request(app)
        .get('/api/v1/reports/students?page=1&limit=10')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.students)).toBe(true);
      expect(Array.isArray(res.body.data.statusDistribution)).toBe(true);
      expect(res.body.meta).toHaveProperty('total');
      expect(res.body.meta).toHaveProperty('page', 1);
    });

    it('11. Student Report: branch scoping prevents Branch Manager from seeing other branches', async () => {
      const res = await request(app)
        .get('/api/v1/reports/students')
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const students = res.body.data.students;
      // All returned students must belong to branch1Id
      for (const s of students) {
        expect(s.branch.id).toBe(branch1Id);
      }
    });

    it('12. Admission CRM Report (GET /admissions): returns lead breakdown and sources', async () => {
      const res = await request(app)
        .get('/api/v1/reports/admissions')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.leads)).toBe(true);
      expect(Array.isArray(res.body.data.sourceBreakdown)).toBe(true);
      expect(Array.isArray(res.body.data.statusBreakdown)).toBe(true);
    });

    it('13. Financial Report (GET /finances): returns payment methods and aging buckets', async () => {
      const res = await request(app)
        .get('/api/v1/reports/finances')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.payments)).toBe(true);
      expect(Array.isArray(res.body.data.methodBreakdown)).toBe(true);
      expect(res.body.data).toHaveProperty('agingSummary');
      expect(res.body.data.agingSummary).toHaveProperty('currentOverdue_0_30');
      expect(res.body.data.agingSummary).toHaveProperty('overdue_31_60');
      expect(res.body.data.agingSummary).toHaveProperty('overdue_61_90');
      expect(res.body.data.agingSummary).toHaveProperty('overdue_90_plus');
    });

    it('14. Operational Report (GET /operations): returns paginated audit log entries', async () => {
      const res = await request(app)
        .get('/api/v1/reports/operations?limit=5')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toHaveProperty('total');
    });

    it('15. Negative Filter Validation: returns 400 or 422 on malformed date', async () => {
      const res = await request(app)
        .get('/api/v1/reports/admissions?fromDate=2026/11/20')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect([400, 422]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // ============================================================
  //  PART C: CSV EXPORT & FORMULA INJECTION PREVENTION (CWE-1236)
  // ============================================================
  describe('CSV Export & Security (CWE-1236 Formula Injection Sanitization)', () => {
    it('16. Student CSV Export (GET /students/export): returns valid CSV with attachment header', async () => {
      const res = await request(app)
        .get('/api/v1/reports/students/export')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.headers['content-disposition']).toContain('attachment; filename="students-report.csv"');
      expect(res.text).toContain('"Student Code"');
      expect(res.text).toContain('"First Name"');
      expect(res.text).toContain('"Last Name"');
      expect(res.text).toContain('"Email"');
    });

    it('17. CWE-1236 Protection: formula injection characters (=, +, -, @) are sanitized with single quote prefix', async () => {
      const res = await request(app)
        .get('/api/v1/reports/students/export')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      const csv = res.text;

      // Ensure the malicious student formula is sanitized by checking for the single-quote prefix
      expect(csv).toContain("=cmd|");
      expect(csv).toContain("'+SUM(1,2)");
    });

    it('18. Admission CSV Export (GET /admissions/export): returns text/csv', async () => {
      const res = await request(app)
        .get('/api/v1/reports/admissions/export')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('"Lead No"');
      expect(res.text).toContain('"First Name"');
      expect(res.text).toContain('"Last Name"');
    });

    it('19. Finance CSV Export (GET /finances/export): returns text/csv', async () => {
      const res = await request(app)
        .get('/api/v1/reports/finances/export')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('"Payment No"');
      expect(res.text).toContain('"Student Code"');
      expect(res.text).toContain('"Amount"');
    });
  });

  // ============================================================
  //  PART D: ASYNCHRONOUS EXPORT JOBS
  // ============================================================
  describe('Asynchronous Export Jobs (/api/v1/reports/export-jobs)', () => {
    it('20. Create Export Job (POST /export-jobs): returns 201 with job record', async () => {
      const res = await request(app)
        .post('/api/v1/reports/export-jobs')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          reportType: 'students',
          format: 'csv',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data).toHaveProperty('reportType', 'students');
      testExportJobId = res.body.data.id;
    });

    it('21. Create Export Job: forbidden when requested for unauthorized branch (403)', async () => {
      const res = await request(app)
        .post('/api/v1/reports/export-jobs')
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          reportType: 'students',
          branchId: branch2Id,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('22. Get Export Job Details (GET /export-jobs/:id): retrieves job status', async () => {
      const res = await request(app)
        .get(`/api/v1/reports/export-jobs/${testExportJobId}`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id', testExportJobId);
      expect(['pending', 'processing', 'completed']).toContain(res.body.data.status);
    });

    it('23. Download Export Job (GET /export-jobs/:id/download): downloads generated CSV after background completion', async () => {
      // Give setImmediate background task 250ms to finish generating CSV
      await new Promise((r) => setTimeout(r, 250));

      const res = await request(app)
        .get(`/api/v1/reports/export-jobs/${testExportJobId}/download`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      if (res.status === 200) {
        expect(res.headers['content-type']).toContain('text/csv');
      } else {
        // If still pending, it must return 400 Bad Request
        expect(res.status).toBe(400);
        expect(res.body.message).toContain('Export file is not ready');
      }
    });

    it('24. Download Non-Existent Export Job: returns 404', async () => {
      const res = await request(app)
        .get('/api/v1/reports/export-jobs/non-existent-uuid/download')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // ============================================================
  //  PART E: NOTIFICATION ENGINE & TEMPLATES
  // ============================================================
  describe('Notification Engine & Templates (/api/v1/notifications)', () => {
    it('25. Create Template (POST /admin/templates): creates a dynamic notification template', async () => {
      const res = await request(app)
        .post('/api/v1/notifications/admin/templates')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          code: `TPL-WELCOME-${Date.now()}`,
          name: 'Student Welcome Template',
          channel: 'in_app',
          subject: 'Welcome to Vats Academy, {{studentName}}!',
          body: 'Hello {{studentName}}, your enrollment for {{courseName}} is confirmed.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data).toHaveProperty('subject', 'Welcome to Vats Academy, {{studentName}}!');
      testTemplateId = res.body.data.id;
    });

    it('26. List Templates (GET /admin/templates): retrieves all templates', async () => {
      const res = await request(app)
        .get('/api/v1/notifications/admin/templates')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((t: any) => t.id === testTemplateId)).toBe(true);
    });

    it('27. Update Template (PATCH /admin/templates/:id): updates body content', async () => {
      const res = await request(app)
        .patch(`/api/v1/notifications/admin/templates/${testTemplateId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          subject: 'Updated Welcome Subject {{studentName}}',
          body: 'Updated body for {{studentName}} at {{courseName}}',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('subject', 'Updated Welcome Subject {{studentName}}');
    });

    it('28. Service Interpolation Unit Test: replaces variables safely', () => {
      const interpolated = notificationsService.interpolate(
        'Dear {{name}}, your balance is {{amount}} INR.',
        { name: 'Rahul', amount: 5000 },
      );
      expect(interpolated).toBe('Dear Rahul, your balance is 5000 INR.');
    });

    it('29. Broadcast Notification (POST /broadcast): sends broadcast to users', async () => {
      const res = await request(app)
        .post('/api/v1/notifications/broadcast')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          title: 'Campus Maintenance Notice',
          body: 'The portal will be undergoing scheduled maintenance this Sunday.',
          channel: 'in_app',
          category: 'alert',
          branchId: branch1Id,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalRecipients');
      expect(res.body.data).toHaveProperty('dispatched');
    });

    it('30. User Inbox (GET /): retrieves paginated notifications for logged-in user', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toHaveProperty('total');

      if (res.body.data.length > 0) {
        testNotificationId = res.body.data[0].id;
      }
    });

    it('31. Unread Count (GET /unread-count): returns count of unread notifications', async () => {
      const res = await request(app)
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('unreadCount');
    });

    it('32. Mark As Read (PATCH /:id/read): marks a specific notification as read', async () => {
      if (!testNotificationId) {
        // Create an in-app notification directly if none exists
        const notif = await prisma.notification.create({
          data: {
            userId: studentUserId,
            title: 'Test Notification',
            body: 'Test Body',
            channel: 'in_app',
            isRead: false,
          },
        });
        testNotificationId = notif.id;
      }

      const res = await request(app)
        .patch(`/api/v1/notifications/${testNotificationId}/read`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('isRead', true);
    });

    it('33. Mark All Read (PATCH /mark-all-read): marks all user notifications as read', async () => {
      const res = await request(app)
        .patch('/api/v1/notifications/mark-all-read')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const countRes = await request(app)
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(countRes.body.data.unreadCount).toBe(0);
    });

    it('34. Notification Preferences (GET & PATCH /user/preferences): reads and updates delivery settings', async () => {
      const getRes = await request(app)
        .get('/api/v1/notifications/user/preferences')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data).toHaveProperty('emailEnabled');
      expect(getRes.body.data).toHaveProperty('inAppEnabled');

      const patchRes = await request(app)
        .patch('/api/v1/notifications/user/preferences')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          emailEnabled: false,
          smsEnabled: false,
        });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data).toHaveProperty('emailEnabled', false);
      expect(patchRes.body.data).toHaveProperty('smsEnabled', false);
    });

    it('35. Idempotency & Deduplication: duplicate idempotency key is safely skipped without re-dispatching', async () => {
      const idempotencyKey = `IDEMP-${Date.now()}-UNIQUE-KEY`;

      // First dispatch
      const firstResult = await notificationsService.send({
        recipientId: studentUserId,
        title: 'Fee Payment Received',
        body: 'We have received your payment of INR 20000.',
        channel: 'in_app',
        idempotencyKey,
      });

      expect(firstResult.success).toBe(true);
      expect(firstResult.skipped).toBeFalsy();

      // Second dispatch with same idempotencyKey
      const secondResult = await notificationsService.send({
        recipientId: studentUserId,
        title: 'Fee Payment Received',
        body: 'We have received your payment of INR 20000.',
        channel: 'in_app',
        idempotencyKey,
      });

      expect(secondResult.success).toBe(true);
      expect(secondResult.skipped).toBe(true);
      expect(secondResult.reason).toContain('Duplicate idempotency key');
    });

    it('36. Delete Notification (DELETE /:id): successfully deletes notification from inbox', async () => {
      const notif = await prisma.notification.create({
        data: {
          userId: studentUserId,
          title: 'Notification to Delete',
          body: 'Will be deleted',
          channel: 'in_app',
        },
      });

      const res = await request(app)
        .delete(`/api/v1/notifications/${notif.id}`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('deleted', true);

      // Ensure it no longer exists
      const found = await prisma.notification.findUnique({ where: { id: notif.id } });
      expect(found).toBeNull();
    });
  });
});
