// ============================================================
//  prisma/seed.ts
//  Seeds the database with initial roles, permissions
//  and a super-admin user.
//  Run: npx ts-node prisma/seed.ts
// ============================================================

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── 1. Create Default Roles (Part 1) ──────────────────
  const defaultRoles = [
    { name: 'Super Admin', slug: 'super_admin', isSystem: true, description: 'Unrestricted system access across all branches' },
    { name: 'Admin', slug: 'admin', isSystem: true, description: 'System-wide administrator with comprehensive access' },
    { name: 'Branch Manager', slug: 'branch_manager', isSystem: true, description: 'Manages operations within assigned branch' },
    { name: 'Counsellor', slug: 'counsellor', isSystem: true, description: 'Manages student counselling and inquiries' },
    { name: 'Admission Executive', slug: 'admission_executive', isSystem: true, description: 'Processes admissions and student onboarding' },
    { name: 'Accountant', slug: 'accountant', isSystem: true, description: 'Manages fees, receipts, payments and refunds' },
    { name: 'Faculty', slug: 'faculty', isSystem: true, description: 'Academic staff and lecturers' },
    { name: 'Student', slug: 'student', isSystem: true, description: 'Portal access for enrolled students' },
  ];

  const roleMap = new Map<string, string>();
  for (const r of defaultRoles) {
    const upserted = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, description: r.description, isSystem: r.isSystem },
      create: r,
    });
    roleMap.set(r.slug, upserted.id);
  }
  console.log(`✅ ${defaultRoles.length} default roles initialized`);

  // ── 2. Create Granular Permissions (Part 2) ───────────
  const modules = [
    'dashboard', 'users', 'roles', 'permissions', 'branches',
    'students', 'leads', 'admissions', 'counselling', 'universities',
    'colleges', 'courses', 'academic-sessions', 'intakes', 'fee-structures',
    'scholarships', 'payments', 'receipts', 'refunds', 'documents',
    'reports', 'notifications', 'cms', 'blogs', 'faqs', 'audit-logs',
  ];

  const actions = [
    'view', 'create', 'edit', 'delete', 'approve',
    'reject', 'export', 'assign', 'refund',
    'transfer', 'status', 'restore',
  ];

  // Specific sensible actions per module
  const moduleActionRules: Record<string, string[]> = {
    dashboard: ['view', 'export'],
    users: ['view', 'create', 'edit', 'delete', 'assign'],
    roles: ['view', 'create', 'edit', 'delete', 'assign'],
    permissions: ['view', 'create', 'edit', 'delete', 'assign'],
    branches: ['view', 'create', 'edit', 'delete', 'assign', 'approve'],
    students: ['view', 'create', 'edit', 'delete', 'export', 'assign', 'transfer', 'status', 'restore'],
    leads: ['view', 'create', 'edit', 'delete', 'assign', 'export'],
    admissions: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export'],
    counselling: ['view', 'create', 'edit', 'delete', 'assign'],
    universities: ['view', 'create', 'edit', 'delete'],
    colleges: ['view', 'create', 'edit', 'delete'],
    courses: ['view', 'create', 'edit', 'delete'],
    'academic-sessions': ['view', 'create', 'edit', 'delete'],
    intakes: ['view', 'create', 'edit', 'delete'],
    'fee-structures': ['view', 'create', 'edit', 'delete'],
    scholarships: ['view', 'create', 'edit', 'delete', 'approve', 'reject'],
    payments: ['view', 'create', 'edit', 'delete', 'export', 'refund'],
    receipts: ['view', 'create', 'export'],
    refunds: ['view', 'create', 'approve', 'reject', 'refund'],
    documents: ['view', 'create', 'edit', 'delete', 'approve', 'reject'],
    reports: ['view', 'export'],
    notifications: ['view', 'create', 'delete'],
    cms: ['view', 'create', 'edit', 'delete'],
    blogs: ['view', 'create', 'edit', 'delete', 'approve'],
    faqs: ['view', 'create', 'edit', 'delete'],
    'audit-logs': ['view', 'export'],
  };

  const createdPermissions = [];
  for (const mod of modules) {
    const modActions = moduleActionRules[mod] || ['view', 'create', 'edit', 'delete'];
    for (const act of modActions) {
      const slug = `${mod}:${act}`;
      const name = `${act.charAt(0).toUpperCase() + act.slice(1)} ${mod.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`;
      const perm = await prisma.permission.upsert({
        where: { slug },
        update: { name, module: mod, action: act },
        create: {
          slug,
          name,
          module: mod,
          action: act,
          description: `Permission to ${act} in ${mod} module`,
        },
      });
      createdPermissions.push(perm);
    }
  }
  console.log(`✅ ${createdPermissions.length} granular permissions seeded`);

  // ── 3. Assign Permissions to Default Roles ─────────────
  // Super Admin gets ALL permissions
  const superAdminRoleId = roleMap.get('super_admin')!;
  for (const perm of createdPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: superAdminRoleId,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: superAdminRoleId,
        permissionId: perm.id,
      },
    });
  }

  // Branch Manager permissions: branches, students, leads, counselling, admissions, catalog view
  const branchManagerRoleId = roleMap.get('branch_manager')!;
  const branchManagerPerms = createdPermissions.filter((p) =>
    (p.module === 'branches' && ['view', 'edit', 'assign'].includes(p.action)) ||
    (p.module === 'students' && ['view', 'create', 'edit', 'export', 'transfer', 'status'].includes(p.action)) ||
    ['leads', 'counselling', 'admissions'].includes(p.module) ||
    (['universities', 'colleges', 'courses', 'academic-sessions', 'intakes', 'dashboard'].includes(p.module) && p.action === 'view'),
  );
  for (const p of branchManagerPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: branchManagerRoleId, permissionId: p.id } },
      update: {},
      create: { roleId: branchManagerRoleId, permissionId: p.id },
    });
  }

  // Counsellor permissions: leads, counselling, admissions:view/create, students:view/create/edit, catalog view
  const counsellorRoleId = roleMap.get('counsellor')!;
  const counsellorPerms = createdPermissions.filter((p) =>
    ['leads', 'counselling'].includes(p.module) ||
    (p.module === 'admissions' && ['view', 'create', 'edit', 'approve'].includes(p.action)) ||
    (p.module === 'students' && ['view', 'create', 'edit'].includes(p.action)) ||
    (['universities', 'colleges', 'courses', 'academic-sessions', 'intakes'].includes(p.module) && p.action === 'view'),
  );
  for (const p of counsellorPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: counsellorRoleId, permissionId: p.id } },
      update: {},
      create: { roleId: counsellorRoleId, permissionId: p.id },
    });
  }

  // Admission Executive permissions: leads, counselling:view, admissions, students, catalog view
  const admissionExecRoleId = roleMap.get('admission_executive')!;
  const admissionExecPerms = createdPermissions.filter((p) =>
    ['admissions', 'leads'].includes(p.module) ||
    (p.module === 'counselling' && ['view', 'create'].includes(p.action)) ||
    (p.module === 'students' && ['view', 'create', 'edit'].includes(p.action)) ||
    (['universities', 'colleges', 'courses', 'academic-sessions', 'intakes'].includes(p.module) && p.action === 'view'),
  );
  for (const p of admissionExecPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: admissionExecRoleId, permissionId: p.id } },
      update: {},
      create: { roleId: admissionExecRoleId, permissionId: p.id },
    });
  }

  // Accountant permissions: payments, receipts, refunds, fee-structures
  const accountantRoleId = roleMap.get('accountant')!;
  const accountantPerms = createdPermissions.filter((p) =>
    ['payments', 'receipts', 'refunds', 'fee-structures'].includes(p.module) ||
    (['courses', 'academic-sessions'].includes(p.module) && p.action === 'view'),
  );
  for (const p of accountantPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: accountantRoleId, permissionId: p.id } },
      update: {},
      create: { roleId: accountantRoleId, permissionId: p.id },
    });
  }

  // Student permissions: self view documents, courses, catalog, payments:view
  const studentRoleId = roleMap.get('student')!;
  const studentPerms = createdPermissions.filter((p) =>
    ['courses', 'universities', 'colleges', 'academic-sessions', 'intakes', 'faqs'].includes(p.module) ||
    (['payments', 'receipts', 'documents'].includes(p.module) && p.action === 'view'),
  );
  for (const p of studentPerms) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: studentRoleId, permissionId: p.id } },
      update: {},
      create: { roleId: studentRoleId, permissionId: p.id },
    });
  }

  // ── 4. Create default branch ───────────────────────────
  const branch = await prisma.branch.upsert({
    where: { code: 'HQ' },
    update: {},
    create: {
      name: 'Vats Academy – Head Office',
      code: 'HQ',
      city: 'Delhi',
      state: 'Delhi',
      email: 'hq@vatsacademy.com',
      phone: '+91-1122334455',
    },
  });

  // ── 5. Create super-admin user ─────────────────────────
  const passwordHash = await bcrypt.hash('Admin@123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@vatsacademy.com' },
    update: { roleId: superAdminRoleId, branchId: branch.id },
    create: {
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin@vatsacademy.com',
      phone: '+91-9999999999',
      passwordHash,
      roleId: superAdminRoleId,
      branchId: branch.id,
      isEmailVerified: true,
      isActive: true,
    },
  });

  // Assign user_role record as well
  await prisma.userRole.upsert({
    where: {
      userId_roleId_branchId: {
        userId: admin.id,
        roleId: superAdminRoleId,
        branchId: branch.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: superAdminRoleId,
      branchId: branch.id,
    },
  });

  console.log(`✅ Super admin user seeded: ${admin.email}`);
  console.log('🌱 Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
