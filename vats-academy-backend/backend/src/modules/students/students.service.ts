// ============================================================
//  src/modules/students/students.service.ts
//  Business logic, state machine, and authorization orchestration for Students.
// ============================================================

import { studentsRepository } from './students.repository';
import {
  CreateStudentDto,
  UpdateStudentDto,
  StudentStatus,
  StudentsFilter,
  CreateStudentAddressDto,
  UpdateStudentAddressDto,
  CreateStudentGuardianDto,
  UpdateStudentGuardianDto,
  CreateStudentAcademicHistoryDto,
  UpdateStudentAcademicHistoryDto,
  CreateStudentDocumentDto,
  VerifyStudentDocumentDto,
  CreateStudentNoteDto,
  UpdateStudentNoteDto,
} from './students.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta, toPrismaSkipTake } from '../../utils/pagination';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';
import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { recordAuditLog, recordAuditLogInTx } from '../../utils/audit';
import fs from 'fs';
import path from 'path';

// Allowed state transitions for Student Lifecycle
const ALLOWED_TRANSITIONS: Record<StudentStatus, StudentStatus[]> = {
  registered: ['active', 'admitted', 'inactive', 'withdrawn'],
  admitted: ['active', 'enrolled', 'registered', 'inactive'],
  enrolled: ['active', 'suspended', 'alumni', 'completed', 'inactive'],
  active: ['suspended', 'inactive', 'completed', 'transferred', 'withdrawn'],
  inactive: ['active', 'registered', 'enrolled'],
  suspended: ['active', 'enrolled', 'inactive'],
  transferred: ['active'],
  completed: [], // Terminal status
  withdrawn: [], // Terminal status
  alumni: [], // Terminal status
};

export class StudentsService {
  /**
   * Helper to resolve parent student and enforce strict multi-branch authorization.
   * Throws 404 if student does not exist, 403 Forbidden if user lacks branch access.
   */
  async resolveAndAuthorizeStudent(studentId: string, userId: string) {
    const student = await prisma.student.findFirst({
      where: { id: studentId, deletedAt: null },
      select: { id: true, studentCode: true, branchId: true, status: true, isActive: true },
    });

    if (!student) {
      throw ApiError.notFound('Student not found.');
    }

    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null && !authorizedBranches.includes(student.branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to access data for this student.',
      );
    }

    return student;
  }

  /**
   * Generates a unique, concurrency-safe student code.
   * Format: VAT-YYYY-BRANCH_CODE-XXXX
   */
  async generateUniqueStudentCode(
    branchId: string,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<string> {
    const branch = await client.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });

    if (!branch) {
      throw ApiError.badRequest('Invalid branch ID specified.');
    }

    const year = new Date().getFullYear();
    const branchCode = branch.code.toUpperCase();

    // Atomic increment using database upsert inside transaction
    const sequence = await studentsRepository.getNextSequence(branchId, year, client);
    const padded = String(sequence).padStart(4, '0');

    return `VAT-${year}-${branchCode}-${padded}`;
  }

  /**
   * Create a new student with atomic code generation and nested details.
   */
  async create(
    dto: CreateStudentDto,
    creatorUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const authorizedBranches = await getUserAuthorizedBranches(creatorUserId);

    let targetBranchId: string;
    if (authorizedBranches === null) {
      // Super Admin: can specify any branch or fallback to default HQ
      if (dto.branchId) {
        targetBranchId = dto.branchId;
      } else {
        const hq = await prisma.branch.findFirst({ where: { code: 'HQ', deletedAt: null } });
        targetBranchId = hq?.id ?? (await prisma.branch.findFirstOrThrow()).id;
      }
    } else {
      if (authorizedBranches.length === 0) {
        throw ApiError.forbidden('You are not assigned to any active branch.');
      }
      if (dto.branchId) {
        if (!authorizedBranches.includes(dto.branchId)) {
          throw ApiError.forbidden('Cross-branch violation: You cannot create students in this branch.');
        }
        targetBranchId = dto.branchId;
      } else {
        targetBranchId = authorizedBranches[0]!;
      }
    }

    // Verify target branch exists and is active
    const branch = await prisma.branch.findFirst({
      where: { id: targetBranchId, deletedAt: null },
    });
    if (!branch || !branch.isActive) {
      throw ApiError.badRequest('Target branch does not exist or is inactive.');
    }

    // Validate Stage 5 academic entities if provided
    if (dto.universityId) {
      const university = await prisma.university.findFirst({
        where: { id: dto.universityId, deletedAt: null },
      });
      if (!university || !university.isActive) {
        throw ApiError.badRequest('Specified university does not exist or is inactive.');
      }
    }

    if (dto.collegeId) {
      const college = await prisma.college.findFirst({
        where: { id: dto.collegeId, deletedAt: null },
      });
      if (!college || !college.isActive) {
        throw ApiError.badRequest('Specified college does not exist or is inactive.');
      }
      if (dto.universityId && college.universityId !== dto.universityId) {
        throw ApiError.badRequest('Specified college does not belong to the selected university.');
      }
    }

    if (dto.courseId) {
      const course = await prisma.course.findFirst({
        where: { id: dto.courseId, deletedAt: null },
      });
      if (!course || !course.isActive) {
        throw ApiError.badRequest('Specified course does not exist or is inactive.');
      }
    }

    if (dto.academicSessionId) {
      const session = await prisma.academicSession.findFirst({
        where: { id: dto.academicSessionId, deletedAt: null },
      });
      if (!session) {
        throw ApiError.badRequest('Specified academic session does not exist.');
      }
    }

    if (dto.intakeId) {
      const intake = await prisma.intake.findFirst({
        where: { id: dto.intakeId, deletedAt: null },
      });
      if (!intake) {
        throw ApiError.badRequest('Specified intake does not exist.');
      }
    }

    // Check duplicate phone in target branch
    const phoneExists = await studentsRepository.findByPhone(dto.phone, targetBranchId);
    if (phoneExists) {
      throw ApiError.conflict(
        `A student with phone number '${dto.phone}' is already registered in this branch.`,
      );
    }

    // Execute atomic creation in transaction with retry resilience
    let attempts = 0;
    while (attempts < 3) {
      try {
        return await prisma.$transaction(async (tx) => {
          const studentCode = await this.generateUniqueStudentCode(targetBranchId, tx);
          const student = await studentsRepository.createStudent(studentCode, dto, targetBranchId, tx);

          // In-transaction audit logging
          await recordAuditLogInTx(tx, {
            userId: creatorUserId,
            action: 'STUDENT_CREATE',
            module: 'students',
            targetId: student.id,
            newData: student as unknown as Record<string, unknown>,
            ipAddress: meta?.ip,
            userAgent: meta?.userAgent,
          });

          return student;
        });
      } catch (err: any) {
        attempts++;
        if (err.code === 'P2002' && attempts < 3) {
          // Retry on unique sequence collision
          continue;
        }
        throw err;
      }
    }

    throw ApiError.internal('Failed to generate unique student code after 3 attempts.');
  }

  /**
   * List students with filtering, search, and pagination.
   */
  async getAll(filter: StudentsFilter, userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);

    if (authorizedBranches !== null) {
      if (authorizedBranches.length === 0) {
        const pagination = parsePagination(filter);
        return { data: [], meta: buildPaginationMeta(0, pagination) };
      }
      filter.accessibleBranchIds = authorizedBranches;
    } else {
      filter.accessibleBranchIds = null;
    }

    const pagination = parsePagination(filter);
    const prismaPagination = toPrismaSkipTake(pagination);

    const [data, total] = await Promise.all([
      studentsRepository.findAll({ ...filter, ...prismaPagination }),
      studentsRepository.count(filter),
    ]);

    return { data, meta: buildPaginationMeta(total, pagination) };
  }

  /**
   * Get 360-degree student details by ID.
   */
  async getById(id: string, userId: string) {
    await this.resolveAndAuthorizeStudent(id, userId);

    const student = await studentsRepository.findById(id, true);
    if (!student) {
      throw ApiError.notFound('Student not found.');
    }

    return student;
  }

  /**
   * Update student profile fields.
   */
  async update(
    id: string,
    dto: UpdateStudentDto,
    updaterUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const student = await this.resolveAndAuthorizeStudent(id, updaterUserId);

    // If phone number is updated, check for collision in the branch
    if (dto.phone && dto.phone !== student.id) {
      const existing = await studentsRepository.findByPhone(dto.phone, student.branchId);
      if (existing && existing.id !== id) {
        throw ApiError.conflict(`A student with phone '${dto.phone}' already exists in this branch.`);
      }
    }

    // Validate Stage 5 foreign keys if updated
    if (dto.universityId) {
      const university = await prisma.university.findFirst({
        where: { id: dto.universityId, deletedAt: null },
      });
      if (!university || !university.isActive) {
        throw ApiError.badRequest('Specified university does not exist or is inactive.');
      }
    }

    if (dto.collegeId) {
      const college = await prisma.college.findFirst({
        where: { id: dto.collegeId, deletedAt: null },
      });
      if (!college || !college.isActive) {
        throw ApiError.badRequest('Specified college does not exist or is inactive.');
      }
    }

    if (dto.courseId) {
      const course = await prisma.course.findFirst({
        where: { id: dto.courseId, deletedAt: null },
      });
      if (!course || !course.isActive) {
        throw ApiError.badRequest('Specified course does not exist or is inactive.');
      }
    }

    if (dto.academicSessionId) {
      const session = await prisma.academicSession.findFirst({
        where: { id: dto.academicSessionId, deletedAt: null },
      });
      if (!session) {
        throw ApiError.badRequest('Specified academic session does not exist.');
      }
    }

    if (dto.intakeId) {
      const intake = await prisma.intake.findFirst({
        where: { id: dto.intakeId, deletedAt: null },
      });
      if (!intake) {
        throw ApiError.badRequest('Specified intake does not exist.');
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await studentsRepository.update(id, dto);

      await recordAuditLogInTx(tx, {
        userId: updaterUserId,
        action: 'STUDENT_UPDATE',
        module: 'students',
        targetId: id,
        newData: dto as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Update student status following state machine rules.
   */
  async updateStatus(
    id: string,
    newStatus: StudentStatus,
    updaterUserId: string,
    reason?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const student = await this.resolveAndAuthorizeStudent(id, updaterUserId);
    const currentStatus = student.status as StudentStatus;

    if (currentStatus === newStatus) {
      return student;
    }

    // Check allowed transition
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw ApiError.badRequest(
        `Invalid status transition: Cannot transition student from '${currentStatus}' to '${newStatus}'.`,
      );
    }

    // Synchronize isActive flag with status
    const isActive = newStatus !== 'inactive' && newStatus !== 'suspended';

    const updated = await prisma.$transaction(async (tx) => {
      const res = await studentsRepository.updateStatus(id, newStatus, isActive, tx);

      await recordAuditLogInTx(tx, {
        userId: updaterUserId,
        action: 'STUDENT_STATUS_UPDATE',
        module: 'students',
        targetId: id,
        oldData: { status: currentStatus, isActive: student.isActive },
        newData: { status: newStatus, isActive, reason },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Soft-delete student.
   */
  async delete(id: string, deleterUserId: string, meta?: { ip?: string; userAgent?: string }) {
    await this.resolveAndAuthorizeStudent(id, deleterUserId);

    await prisma.$transaction(async (tx) => {
      await studentsRepository.softDelete(id, tx);

      await recordAuditLogInTx(tx, {
        userId: deleterUserId,
        action: 'STUDENT_DELETE',
        module: 'students',
        targetId: id,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    });

    return { success: true };
  }

  /**
   * Restore soft-deleted student.
   */
  async restore(id: string, operatorUserId: string, meta?: { ip?: string; userAgent?: string }) {
    const student = await prisma.student.findFirst({
      where: { id },
      select: { id: true, studentCode: true, branchId: true, deletedAt: true },
    });

    if (!student) {
      throw ApiError.notFound('Student not found.');
    }

    if (!student.deletedAt) {
      throw ApiError.badRequest('Student is not deleted.');
    }

    const authorizedBranches = await getUserAuthorizedBranches(operatorUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(student.branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to restore data for this student.',
      );
    }

    const restored = await prisma.$transaction(async (tx) => {
      const res = await studentsRepository.restore(id, tx);

      await recordAuditLogInTx(tx, {
        userId: operatorUserId,
        action: 'STUDENT_RESTORE',
        module: 'students',
        targetId: id,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });

      return res;
    });

    return restored;
  }

  /**
   * Transfer student to another branch with immutable transfer record.
   */
  async transferBranch(
    studentId: string,
    toBranchId: string,
    reason: string,
    operatorUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const student = await this.resolveAndAuthorizeStudent(studentId, operatorUserId);

    if (student.branchId === toBranchId) {
      throw ApiError.badRequest('Student is already in the specified branch.');
    }

    const targetBranch = await prisma.branch.findFirst({
      where: { id: toBranchId, deletedAt: null },
    });
    if (!targetBranch || !targetBranch.isActive) {
      throw ApiError.badRequest('Target branch does not exist or is inactive.');
    }

    const result = await studentsRepository.transferBranch(
      studentId,
      student.branchId,
      toBranchId,
      operatorUserId,
      reason,
    );

    await recordAuditLog({
      userId: operatorUserId,
      action: 'STUDENT_BRANCH_TRANSFER',
      module: 'students',
      targetId: studentId,
      oldData: { branchId: student.branchId },
      newData: { branchId: toBranchId, reason },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return result;
  }

  /**
   * Get branch transfer audit history for a student.
   */
  async getTransferHistory(studentId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.getTransferHistory(studentId);
  }

  /**
   * Get student metrics for dashboard.
   */
  async getDashboardMetrics(userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);

    if (authorizedBranches !== null && authorizedBranches.length === 0) {
      return {
        total: 0,
        active: 0,
        inactive: 0,
        suspended: 0,
        completed: 0,
        branchDistribution: [],
        courseDistribution: [],
        recentStudents: [],
      };
    }

    return studentsRepository.getDashboardMetrics(authorizedBranches);
  }

  /**
   * Link or unlink student user account.
   */
  async linkUser(
    id: string,
    targetUserId: string | null,
    operatorUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const student = await this.resolveAndAuthorizeStudent(id, operatorUserId);

    if (targetUserId) {
      // Validate user existence and status
      const user = await prisma.user.findFirst({
        where: { id: targetUserId, deletedAt: null },
        include: { role: true },
      });

      if (!user || !user.isActive) {
        throw ApiError.badRequest('Target user account not found or is inactive.');
      }

      // Validate branch match: user's branch must match student's branch (or user is super admin)
      if (user.branchId && user.branchId !== student.branchId) {
        throw ApiError.forbidden('Cannot link a user assigned to a different branch.');
      }

      // Check if user is already linked to another student
      const existingLink = await studentsRepository.findByUserId(targetUserId);
      if (existingLink && existingLink.id !== id) {
        throw ApiError.conflict('This user account is already linked to another student.');
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await studentsRepository.linkUser(id, targetUserId);

      await recordAuditLogInTx(tx, {
        userId: operatorUserId,
        action: 'STUDENT_USER_LINK',
        module: 'students',
        targetId: id,
        newData: { linkedUserId: targetUserId },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });

      return res;
    });

    return updated;
  }

  /**
   * Export students to CSV with formula injection sanitization.
   */
  async exportStudents(filter: StudentsFilter, userId: string): Promise<string> {
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null) {
      filter.accessibleBranchIds = authorizedBranches;
    }

    const students = await studentsRepository.findAll({
      ...filter,
      take: 2000, // Export ceiling per batch
    });

    // CSV header
    const headers = [
      'Student Code',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Date of Birth',
      'Gender',
      'Status',
      'Branch Code',
      'Branch Name',
      'Created At',
    ];

    // CSV formula injection escape helper (CWE-1236)
    const sanitizeCell = (val: unknown): string => {
      if (val === null || val === undefined) return '""';
      let str = String(val).replace(/"/g, '""');
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`; // Prefix with single quote to prevent spreadsheet execution
      }
      return `"${str}"`;
    };

    const rows = students.map((s) => [
      sanitizeCell(s.studentCode),
      sanitizeCell(s.firstName),
      sanitizeCell(s.lastName),
      sanitizeCell(s.email ?? ''),
      sanitizeCell(s.phone),
      sanitizeCell(s.dateOfBirth ? s.dateOfBirth.toISOString().slice(0, 10) : ''),
      sanitizeCell(s.gender ?? ''),
      sanitizeCell(s.status),
      sanitizeCell(s.branch.code),
      sanitizeCell(s.branch.name),
      sanitizeCell(s.createdAt.toISOString()),
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  /* ─── Sub-Resource: Addresses ──────────────────────────── */
  async getAddresses(studentId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.getAddresses(studentId);
  }

  async createAddress(studentId: string, dto: CreateStudentAddressDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.createAddress(studentId, dto);
  }

  async updateAddress(studentId: string, addressId: string, dto: UpdateStudentAddressDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const existing = await studentsRepository.findAddressById(addressId);
    if (!existing || existing.studentId !== studentId) {
      throw ApiError.notFound('Address not found for this student.');
    }
    return studentsRepository.updateAddress(addressId, studentId, dto);
  }

  async deleteAddress(studentId: string, addressId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const existing = await studentsRepository.findAddressById(addressId);
    if (!existing || existing.studentId !== studentId) {
      throw ApiError.notFound('Address not found for this student.');
    }
    await studentsRepository.deleteAddress(addressId);
    return { success: true };
  }

  /* ─── Sub-Resource: Guardians ──────────────────────────── */
  async getGuardians(studentId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.getGuardians(studentId);
  }

  async createGuardian(studentId: string, dto: CreateStudentGuardianDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.createGuardian(studentId, dto);
  }

  async updateGuardian(studentId: string, guardianId: string, dto: UpdateStudentGuardianDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const existing = await studentsRepository.findGuardianById(guardianId);
    if (!existing || existing.studentId !== studentId) {
      throw ApiError.notFound('Guardian not found for this student.');
    }
    return studentsRepository.updateGuardian(guardianId, studentId, dto);
  }

  async deleteGuardian(studentId: string, guardianId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const existing = await studentsRepository.findGuardianById(guardianId);
    if (!existing || existing.studentId !== studentId) {
      throw ApiError.notFound('Guardian not found for this student.');
    }
    await studentsRepository.deleteGuardian(guardianId);
    return { success: true };
  }

  /* ─── Sub-Resource: Academic History ───────────────────── */
  async getAcademicHistory(studentId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.getAcademicHistory(studentId);
  }

  async createAcademicHistory(studentId: string, dto: CreateStudentAcademicHistoryDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.createAcademicHistory(studentId, dto);
  }

  async updateAcademicHistory(
    studentId: string,
    historyId: string,
    dto: UpdateStudentAcademicHistoryDto,
    userId: string,
  ) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const existing = await studentsRepository.findAcademicHistoryById(historyId);
    if (!existing || existing.studentId !== studentId) {
      throw ApiError.notFound('Academic qualification record not found.');
    }
    return studentsRepository.updateAcademicHistory(historyId, dto);
  }

  async deleteAcademicHistory(studentId: string, historyId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const existing = await studentsRepository.findAcademicHistoryById(historyId);
    if (!existing || existing.studentId !== studentId) {
      throw ApiError.notFound('Academic qualification record not found.');
    }
    await studentsRepository.deleteAcademicHistory(historyId);
    return { success: true };
  }

  /* ─── Sub-Resource: Documents ──────────────────────────── */
  async getDocuments(studentId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.getDocuments(studentId);
  }

  async createDocument(studentId: string, dto: CreateStudentDocumentDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.createDocument(studentId, dto);
  }

  async getDocumentForDownload(studentId: string, docId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const doc = await studentsRepository.findDocumentById(docId);
    if (!doc || doc.studentId !== studentId) {
      throw ApiError.notFound('Document not found for this student.');
    }

    return doc;
  }

  async verifyDocument(
    studentId: string,
    docId: string,
    dto: VerifyStudentDocumentDto,
    verifierUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    await this.resolveAndAuthorizeStudent(studentId, verifierUserId);
    const doc = await studentsRepository.findDocumentById(docId);
    if (!doc || doc.studentId !== studentId) {
      throw ApiError.notFound('Document not found for this student.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await studentsRepository.verifyDocument(
        docId,
        dto.status,
        verifierUserId,
        dto.rejectionReason,
      );

      await recordAuditLogInTx(tx, {
        userId: verifierUserId,
        action: 'STUDENT_DOCUMENT_VERIFY',
        module: 'students',
        targetId: docId,
        oldData: { status: doc.status },
        newData: { status: dto.status, rejectionReason: dto.rejectionReason },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });

      return res;
    });

    return updated;
  }

  async deleteDocument(studentId: string, docId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const doc = await studentsRepository.findDocumentById(docId);
    if (!doc || doc.studentId !== studentId) {
      throw ApiError.notFound('Document not found for this student.');
    }

    await studentsRepository.deleteDocument(docId);

    // If file exists on local filesystem, remove it safely
    try {
      if (fs.existsSync(doc.filePath)) {
        fs.unlinkSync(doc.filePath);
      }
    } catch {
      // Non-fatal if file unlink fails
    }

    return { success: true };
  }

  /* ─── Sub-Resource: Notes ──────────────────────────────── */
  async getNotes(studentId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    return studentsRepository.getNotes(studentId, true);
  }

  async createNote(studentId: string, authorId: string, dto: CreateStudentNoteDto) {
    await this.resolveAndAuthorizeStudent(studentId, authorId);
    return studentsRepository.createNote(studentId, authorId, dto);
  }

  async updateNote(studentId: string, noteId: string, dto: UpdateStudentNoteDto, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const note = await studentsRepository.findNoteById(noteId);
    if (!note || note.studentId !== studentId) {
      throw ApiError.notFound('Note not found for this student.');
    }
    return studentsRepository.updateNote(noteId, dto);
  }

  async deleteNote(studentId: string, noteId: string, userId: string) {
    await this.resolveAndAuthorizeStudent(studentId, userId);
    const note = await studentsRepository.findNoteById(noteId);
    if (!note || note.studentId !== studentId) {
      throw ApiError.notFound('Note not found for this student.');
    }
    await studentsRepository.deleteNote(noteId);
    return { success: true };
  }
}

export const studentsService = new StudentsService();
