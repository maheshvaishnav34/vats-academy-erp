// ============================================================
//  tests/fees.test.ts
//  Comprehensive Integration Tests for Stage 8 — Fee & Payment Management Module.
// ============================================================

import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import bcrypt from 'bcryptjs';

const app = createApp();

describe('Stage 8 — Fee & Payment Management Integration Tests', () => {
  let superAdminToken: string;
  let accountantToken: string;
  let branchManagerToken: string;

  let superAdminUserId: string;
  let accountantUserId: string;
  let branchManagerUserId: string;

  let hqBranchId: string;
  let bmBranchId: string;
  let secBranchId: string;

  let testStudentId: string;
  let secStudentId: string;

  let testFeeCategoryId: string;
  let testFeeStructureId: string;
  let testScholarshipId: string;
  let fixedScholarshipId: string;

  let testAllocationId: string;
  let testAllocationCode: string;
  let testInvoiceId: string;

  let testCashPaymentId: string;
  let testChequePaymentId: string;
  let testReceiptId: string;
  let testRefundId: string;

  beforeAll(async () => {
    // 0. Clean up financial tables
    await prisma.refund.deleteMany({});
    await prisma.receipt.deleteMany({});
    await prisma.paymentAllocation.deleteMany({});
    await prisma.payment.deleteMany({});
    await prisma.invoiceItem.deleteMany({});
    await prisma.invoice.deleteMany({});
    await prisma.feeInstallment.deleteMany({});
    await prisma.studentFeeAllocationItem.deleteMany({});
    await prisma.studentFeeAllocation.deleteMany({});
    await prisma.feeStructureItem.deleteMany({});
    await prisma.feeStructure.deleteMany({});
    await prisma.feeCategory.deleteMany({});
    await prisma.scholarship.deleteMany({});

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
      where: { code: 'BM-FEE-01' },
      update: {},
      create: {
        name: 'Vats Academy – North Branch',
        code: 'BM-FEE-01',
        city: 'Delhi',
        state: 'Delhi',
        email: 'north@vatsacademy.com',
      },
    });
    bmBranchId = bmBranch.id;

    const secBranch = await prisma.branch.upsert({
      where: { code: 'SEC-FEE-02' },
      update: {},
      create: {
        name: 'Vats Academy – Jaipur Branch',
        code: 'SEC-FEE-02',
        city: 'Jaipur',
        state: 'Rajasthan',
        email: 'jaipur-fee@vatsacademy.com',
      },
    });
    secBranchId = secBranch.id;

    const pwdHash = await bcrypt.hash('Test@1234', 10);

    // 2. Roles
    const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
    const accountantRole = await prisma.role.findUnique({ where: { slug: 'accountant' } });
    const branchManagerRole = await prisma.role.findUnique({ where: { slug: 'branch_manager' } });

    // Grant all financial permissions to accountant & branch manager
    const feePerms = await prisma.permission.findMany({
      where: { module: { in: ['fee-structures', 'scholarships', 'payments', 'receipts', 'refunds', 'students'] } },
    });

    for (const p of feePerms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: accountantRole!.id, permissionId: p.id } },
        update: {},
        create: { roleId: accountantRole!.id, permissionId: p.id },
      });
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

    // 4. Accountant User
    const accountantUser = await prisma.user.upsert({
      where: { email: 'accountant.fee.test@vatsacademy.com' },
      update: { roleId: accountantRole!.id, branchId: bmBranchId, isActive: true },
      create: {
        firstName: 'Finance',
        lastName: 'Accountant',
        email: 'accountant.fee.test@vatsacademy.com',
        passwordHash: pwdHash,
        roleId: accountantRole!.id,
        branchId: bmBranchId,
        isActive: true,
      },
    });
    accountantUserId = accountantUser.id;

    await prisma.userBranch.upsert({
      where: { userId_branchId: { userId: accountantUser.id, branchId: bmBranchId } },
      update: { isPrimary: true },
      create: { userId: accountantUser.id, branchId: bmBranchId, isPrimary: true },
    });

    const accRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: 'accountant.fee.test@vatsacademy.com', password: 'Test@1234' });
    accountantToken = accRes.body.data.tokens.accessToken;

    // 5. Branch Manager User (restricted to bmBranchId)
    const bmUser = await prisma.user.upsert({
      where: { email: 'bm.fee.test@vatsacademy.com' },
      update: { roleId: branchManagerRole!.id, branchId: bmBranchId, isActive: true },
      create: {
        firstName: 'Branch',
        lastName: 'Manager',
        email: 'bm.fee.test@vatsacademy.com',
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
      .send({ identifier: 'bm.fee.test@vatsacademy.com', password: 'Test@1234' });
    branchManagerToken = bmRes.body.data.tokens.accessToken;

    // 6. Test Students
    const student1 = await prisma.student.create({
      data: {
        studentCode: `STU-FEE-${Date.now()}-01`,
        firstName: 'Rahul',
        lastName: 'Verma',
        email: `rahul.fee.${Date.now()}@example.com`,
        phone: `9811${Math.floor(100000 + Math.random() * 900000)}`,
        branchId: bmBranchId,
        status: 'enrolled',
      },
    });
    testStudentId = student1.id;

    const student2 = await prisma.student.create({
      data: {
        studentCode: `STU-FEE-${Date.now()}-02`,
        firstName: 'Sneha',
        lastName: 'Sharma',
        email: `sneha.fee.${Date.now()}@example.com`,
        phone: `9822${Math.floor(100000 + Math.random() * 900000)}`,
        branchId: secBranchId,
        status: 'enrolled',
      },
    });
    secStudentId = student2.id;
  });

  // ════════════════════════════════════════════════════════════
  // 1. Fee Category Management
  // ════════════════════════════════════════════════════════════
  describe('1. Fee Category Management', () => {
    it('1.1 should create a fee category with uppercase code', async () => {
      const res = await request(app)
        .post('/api/v1/fee-structures/categories')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          name: 'Tuition Fee',
          code: 'tui-fee',
          description: 'Standard academic tuition fees',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toBe('TUI-FEE');
      expect(res.body.data.name).toBe('Tuition Fee');
      testFeeCategoryId = res.body.data.id;
    });

    it('1.2 should reject duplicate category code (409 Conflict)', async () => {
      const res = await request(app)
        .post('/api/v1/fee-structures/categories')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          name: 'Tuition Fee Duplicate',
          code: 'tui-fee',
        });

      expect(res.status).toBe(409);
    });

    it('1.3 should list categories with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/fee-structures/categories')
        .set('Authorization', `Bearer ${accountantToken}`)
        .query({ page: 1, limit: 10 });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.meta).toBeDefined();
    });
  });

  // ════════════════════════════════════════════════════════════
  // 2. Fee Structure Management
  // ════════════════════════════════════════════════════════════
  describe('2. Fee Structure Management', () => {
    it('2.1 should create multi-item fee structure with automatic total computation', async () => {
      // Also create a second category for testing items
      const cat2 = await request(app)
        .post('/api/v1/fee-structures/categories')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({ name: 'Exam Fee', code: 'EXM-FEE' });

      const res = await request(app)
        .post('/api/v1/fee-structures')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          code: 'FS-BTECH-2026',
          name: 'B.Tech Full Year Fee Structure 2026',
          branchId: bmBranchId,
          currency: 'INR',
          items: [
            { feeCategoryId: testFeeCategoryId, label: 'Annual Tuition', amount: 80000, isMandatory: true, sortOrder: 1 },
            { feeCategoryId: cat2.body.data.id, label: 'Semester Exam Fee', amount: 20000, isMandatory: true, sortOrder: 2 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe('FS-BTECH-2026');
      expect(Number(res.body.data.totalAmount)).toBe(100000); // 80000 + 20000
      expect(res.body.data.items.length).toBe(2);
      expect(res.body.data.version).toBe(1);
      testFeeStructureId = res.body.data.id;
    });

    it('2.2 should reject duplicate fee structure code (409 Conflict)', async () => {
      const res = await request(app)
        .post('/api/v1/fee-structures')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          code: 'FS-BTECH-2026',
          name: 'Duplicate Structure',
          items: [{ feeCategoryId: testFeeCategoryId, label: 'Fee', amount: 5000 }],
        });

      expect(res.status).toBe(409);
    });

    it('2.3 should fetch fee structure by ID with nested items', async () => {
      const res = await request(app)
        .get(`/api/v1/fee-structures/${testFeeStructureId}`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testFeeStructureId);
      expect(res.body.data.items).toBeDefined();
      expect(res.body.data.items.length).toBe(2);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 3. Scholarship Management
  // ════════════════════════════════════════════════════════════
  describe('3. Scholarship Management', () => {
    it('3.1 should create percentage-based scholarship', async () => {
      const res = await request(app)
        .post('/api/v1/scholarships')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          code: 'MERIT-20',
          name: 'Merit Scholarship 20%',
          type: 'percentage',
          discountPct: 20,
          maxDiscount: 25000,
          criteria: 'Above 90% in 12th Board Exams',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe('MERIT-20');
      expect(Number(res.body.data.discountPct)).toBe(20);
      expect(Number(res.body.data.maxDiscount)).toBe(25000);
      testScholarshipId = res.body.data.id;
    });

    it('3.2 should create fixed-amount scholarship', async () => {
      const res = await request(app)
        .post('/api/v1/scholarships')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          code: 'SIBLING-10K',
          name: 'Sibling Concession Rs. 10,000',
          type: 'fixed_amount',
          discountAmt: 10000,
        });

      expect(res.status).toBe(201);
      expect(Number(res.body.data.discountAmt)).toBe(10000);
      fixedScholarshipId = res.body.data.id;
    });

    it('3.3 should reject percentage scholarship without discountPct', async () => {
      const res = await request(app)
        .post('/api/v1/scholarships')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          code: 'INVALID-SCH',
          name: 'Invalid Scholarship',
          type: 'percentage',
        });

      expect(res.status).toBe(422);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 4. Student Fee Allocation
  // ════════════════════════════════════════════════════════════
  describe('4. Student Fee Allocation', () => {
    it('4.1 should allocate fees with scholarship and generate semester installment schedule', async () => {
      // Structure total = 100,000. Merit scholarship = 20% -> 20,000 discount. Net = 80,000.
      // Semester plan -> 2 installments of 40,000 each.
      const res = await request(app)
        .post('/api/v1/fees/allocations')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          feeStructureId: testFeeStructureId,
          scholarshipId: testScholarshipId,
          branchId: bmBranchId,
          planType: 'semester',
          notes: 'Year 1 Fee Allocation',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.allocationCode).toMatch(/^SFA-\d{4}-BM-FEE-01-\d{4}$/);
      expect(Number(res.body.data.grossAmount)).toBe(100000);
      expect(Number(res.body.data.discountAmount)).toBe(20000);
      expect(Number(res.body.data.netAmount)).toBe(80000);
      expect(Number(res.body.data.outstandingAmount)).toBe(80000);
      expect(Number(res.body.data.paidAmount)).toBe(0);

      // Verify installments
      expect(res.body.data.installments.length).toBe(2);
      expect(Number(res.body.data.installments[0].amount)).toBe(40000);
      expect(Number(res.body.data.installments[1].amount)).toBe(40000);

      // Verify snapshot items
      expect(res.body.data.items.length).toBe(2);
      testAllocationId = res.body.data.id;
      testAllocationCode = res.body.data.allocationCode;
    });

    it('4.2 should fetch fee allocation details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/fees/allocations/${testAllocationId}`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testAllocationId);
      expect(res.body.data.student.id).toBe(testStudentId);
    });

    it('4.3 should update fee structure version when updated after allocation exists', async () => {
      const res = await request(app)
        .patch(`/api/v1/fee-structures/${testFeeStructureId}`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          description: 'Updated fee structure description after allocation',
        });

      expect(res.status).toBe(200);
      // Because allocations exist, version was bumped from 1 to 2
      expect(res.body.data.version).toBe(2);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 5. Multi-Branch Isolation & IDOR Guards
  // ════════════════════════════════════════════════════════════
  describe('5. Multi-Branch Isolation & IDOR Guards', () => {
    it('5.1 should deny Branch Manager allocating fees to student in unauthorized branch (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/v1/fees/allocations')
        .set('Authorization', `Bearer ${branchManagerToken}`)
        .send({
          studentId: secStudentId,
          feeStructureId: testFeeStructureId,
          branchId: secBranchId, // Unauthorized for BM
        });

      expect(res.status).toBe(403);
    });

    it('5.2 should deny Branch Manager viewing allocation in unauthorized branch (403 Forbidden)', async () => {
      // First create allocation in secondary branch via Super Admin
      const secAlloc = await request(app)
        .post('/api/v1/fees/allocations')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          studentId: secStudentId,
          feeStructureId: testFeeStructureId,
          branchId: secBranchId,
          planType: 'single',
        });

      const secAllocId = secAlloc.body.data.id;

      // Try reading it as branch manager
      const res = await request(app)
        .get(`/api/v1/fees/allocations/${secAllocId}`)
        .set('Authorization', `Bearer ${branchManagerToken}`);

      expect(res.status).toBe(403);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 6. Fee Waiver & Concessions
  // ════════════════════════════════════════════════════════════
  describe('6. Fee Waiver & Concessions', () => {
    it('6.1 should apply waiver and adjust net and installment outstanding balances', async () => {
      // Net was 80,000. Apply 10,000 waiver. New net = 70,000. Outstanding = 70,000.
      const res = await request(app)
        .post(`/api/v1/fees/allocations/${testAllocationId}/waiver`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          waiverAmount: 10000,
          waiverReason: 'COVID Relief & Special Scholarship Board approval',
        });

      expect(res.status).toBe(200);
      expect(Number(res.body.data.waiverAmount)).toBe(10000);
      expect(Number(res.body.data.netAmount)).toBe(70000);
      expect(Number(res.body.data.outstandingAmount)).toBe(70000);

      // Verify installment amounts adjusted: last installment (inst 2) reduced by 10,000 to 30,000
      const inst2 = res.body.data.installments.find((i: any) => i.installmentNo === 2);
      expect(Number(inst2.amount)).toBe(30000);
      expect(Number(inst2.outstandingAmount)).toBe(30000);
    });

    it('6.2 should reject waiver exceeding total outstanding amount (400 Bad Request)', async () => {
      const res = await request(app)
        .post(`/api/v1/fees/allocations/${testAllocationId}/waiver`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          waiverAmount: 999999,
          waiverReason: 'Excessive waiver attempt',
        });

      expect(res.status).toBe(400);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 7. Invoice Management
  // ════════════════════════════════════════════════════════════
  describe('7. Invoice Management', () => {
    it('7.1 should generate invoice with INV-YYYY-BRANCH-XXXX sequence', async () => {
      const res = await request(app)
        .post('/api/v1/invoices')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          allocationId: testAllocationId,
          notes: 'Invoice for Semester 1 Fee',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.invoiceNo).toMatch(/^INV-\d{4}-BM-FEE-01-\d{4}$/);
      expect(Number(res.body.data.totalAmount)).toBeGreaterThan(0);
      expect(res.body.data.status).toBe('issued');
      testInvoiceId = res.body.data.id;
    });

    it('7.2 should fetch invoice by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/invoices/${testInvoiceId}`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testInvoiceId);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 8. Payment Collection & Processing
  // ════════════════════════════════════════════════════════════
  describe('8. Payment Collection & Processing', () => {
    it('8.1 should collect cash payment, settle installment, and auto-generate receipt', async () => {
      const idempotencyKey = `KEY-${Date.now()}-CASH-01`;

      const res = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          branchId: bmBranchId,
          amount: 40000,
          method: 'cash',
          invoiceId: testInvoiceId,
          idempotencyKey,
          notes: 'Paid at counter',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.paymentNo).toMatch(/^PAY-\d{4}-BM-FEE-01-\d{4}$/);
      expect(res.body.data.status).toBe('successful');
      expect(Number(res.body.data.amount)).toBe(40000);

      // Verify auto-generated receipt
      expect(res.body.data.receipt).toBeDefined();
      expect(res.body.data.receipt.receiptNo).toMatch(/^REC-\d{4}-BM-FEE-01-\d{4}$/);
      expect(Number(res.body.data.receipt.amount)).toBe(40000);

      testCashPaymentId = res.body.data.id;
      testReceiptId = res.body.data.receipt.id;
    });

    it('8.2 should return existing payment on duplicate idempotency key without recharging', async () => {
      const idempotencyKey = `KEY-IDEMPOTENT-${Date.now()}`;

      // First call
      const res1 = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          branchId: bmBranchId,
          amount: 5000,
          method: 'upi',
          idempotencyKey,
        });

      expect(res1.status).toBe(201);
      const originalPaymentId = res1.body.data.id;

      // Duplicate call with same idempotencyKey
      const res2 = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          branchId: bmBranchId,
          amount: 5000,
          method: 'upi',
          idempotencyKey,
        });

      expect(res2.status).toBe(201);
      expect(res2.body.data.id).toBe(originalPaymentId);
    });

    it('8.3 should record cheque payment with pending_verification status and without receipt', async () => {
      const res = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          branchId: bmBranchId,
          amount: 15000,
          method: 'cheque',
          bankName: 'State Bank of India',
          transactionRef: 'CHQ-987654',
          chequeDate: '2026-11-25',
          notes: 'Cheque payment awaiting clearance',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('pending_verification');
      expect(res.body.data.receipt).toBeNull();
      testChequePaymentId = res.body.data.id;
    });
  });

  // ════════════════════════════════════════════════════════════
  // 9. Payment Verification Workflow
  // ════════════════════════════════════════════════════════════
  describe('9. Payment Verification Workflow', () => {
    it('9.1 should verify and approve cheque payment, settling balance and creating receipt', async () => {
      const res = await request(app)
        .post(`/api/v1/payments/${testChequePaymentId}/verify`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          status: 'successful',
          notes: 'Cheque cleared in bank account',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('successful');
      expect(res.body.data.verifiedBy).toBeDefined();
      expect(res.body.data.receipt).toBeDefined();
      expect(res.body.data.receipt.receiptNo).toMatch(/^REC-\d{4}-BM-FEE-01-\d{4}$/);
    });

    it('9.2 should reject payment when status is failed', async () => {
      // Create a cheque payment to reject
      const chq = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          studentId: testStudentId,
          branchId: bmBranchId,
          amount: 5000,
          method: 'cheque',
          bankName: 'HDFC',
          transactionRef: 'CHQ-BOUNCE',
        });

      const res = await request(app)
        .post(`/api/v1/payments/${chq.body.data.id}/verify`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          status: 'failed',
          notes: 'Cheque bounced due to insufficient funds',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('failed');
      expect(res.body.data.receipt).toBeNull();
    });
  });

  // ════════════════════════════════════════════════════════════
  // 10. Receipts Management
  // ════════════════════════════════════════════════════════════
  describe('10. Receipts Management', () => {
    it('10.1 should fetch receipt with printable contract details', async () => {
      const res = await request(app)
        .get(`/api/v1/receipts/${testReceiptId}`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(testReceiptId);
      expect(res.body.data.student.studentCode).toBeDefined();
      expect(res.body.data.branch.name).toBeDefined();
      expect(res.body.data.payment.paymentNo).toBeDefined();
    });

    it('10.2 should list receipts with pagination', async () => {
      const res = await request(app)
        .get('/api/v1/receipts')
        .set('Authorization', `Bearer ${accountantToken}`)
        .query({ page: 1, limit: 10 });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ════════════════════════════════════════════════════════════
  // 11. Refunds Lifecycle
  // ════════════════════════════════════════════════════════════
  describe('11. Refunds Lifecycle', () => {
    it('11.1 should submit refund request with REF-YYYY-BRANCH-XXXX sequence', async () => {
      const res = await request(app)
        .post('/api/v1/refunds')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          paymentId: testCashPaymentId,
          amount: 5000,
          reason: 'Excess fee adjustment and concession refund',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.refundNo).toMatch(/^REF-\d{4}-BM-FEE-01-\d{4}$/);
      expect(res.body.data.status).toBe('requested');
      expect(Number(res.body.data.amount)).toBe(5000);
      testRefundId = res.body.data.id;
    });

    it('11.2 should reject refund request exceeding payment amount (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/v1/refunds')
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          paymentId: testCashPaymentId,
          amount: 999999,
          reason: 'Excessive refund attempt',
        });

      expect(res.status).toBe(400);
    });

    it('11.3 should approve refund request', async () => {
      const res = await request(app)
        .post(`/api/v1/refunds/${testRefundId}/review`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          action: 'approve',
          notes: 'Approved by Branch Principal',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('approved');
      expect(res.body.data.approvedBy).toBeDefined();
    });

    it('11.4 should process refund and update payment status to partially_refunded', async () => {
      const res = await request(app)
        .post(`/api/v1/refunds/${testRefundId}/process`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .send({
          refundMethod: 'bank_transfer',
          transactionRef: 'NEFT-REF-771234',
          notes: 'Transferred to student account',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('processed');
      expect(res.body.data.refundedAt).toBeDefined();

      // Verify payment status updated to partially_refunded
      const paymentCheck = await request(app)
        .get(`/api/v1/payments/${testCashPaymentId}`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(paymentCheck.body.data.status).toBe('partially_refunded');
    });
  });

  // ════════════════════════════════════════════════════════════
  // 12. Student Financial Ledger
  // ════════════════════════════════════════════════════════════
  describe('12. Student Financial Ledger', () => {
    it('12.1 should retrieve comprehensive student ledger with running timeline and balances', async () => {
      const res = await request(app)
        .get(`/api/v1/fees/allocations/student/${testStudentId}/ledger`)
        .set('Authorization', `Bearer ${accountantToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.student.id).toBe(testStudentId);
      expect(res.body.data.summary).toBeDefined();
      expect(res.body.data.summary.totalAllocated).toBe(100000);
      expect(res.body.data.summary.totalDiscount).toBe(20000);
      expect(res.body.data.summary.totalWaiver).toBe(10000);
      expect(res.body.data.summary.totalNetFee).toBe(70000);
      expect(res.body.data.summary.totalPaid).toBeGreaterThan(0);
      expect(res.body.data.summary.totalRefunded).toBe(5000);

      // Verify chronologically ordered timeline
      expect(Array.isArray(res.body.data.timeline)).toBe(true);
      expect(res.body.data.timeline.length).toBeGreaterThanOrEqual(3);
    });
  });
});
