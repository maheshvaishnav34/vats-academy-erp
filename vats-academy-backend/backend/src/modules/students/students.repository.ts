// ============================================================
//  src/modules/students/students.repository.ts
//  Database access layer for the Student Management module.
// ============================================================

import { prisma } from '../../config/database';
import {
  CreateStudentDto,
  UpdateStudentDto,
  StudentsFilter,
  StudentStatus,
  CreateStudentAddressDto,
  UpdateStudentAddressDto,
  CreateStudentGuardianDto,
  UpdateStudentGuardianDto,
  CreateStudentAcademicHistoryDto,
  UpdateStudentAcademicHistoryDto,
  CreateStudentDocumentDto,
  CreateStudentNoteDto,
  UpdateStudentNoteDto,
} from './students.types';
import { Prisma } from '@prisma/client';

export class StudentsRepository {
  /**
   * Concurrency-safe atomic sequence generation for studentCode.
   * Executes atomic increment on [branchId, year].
   */
  async getNextSequence(
    branchId: string,
    year: number,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<number> {
    const sequence = await client.studentCodeSequence.upsert({
      where: {
        branchId_year: { branchId, year },
      },
      create: {
        branchId,
        year,
        lastSequence: 1,
      },
      update: {
        lastSequence: { increment: 1 },
      },
      select: { lastSequence: true },
    });

    return sequence.lastSequence;
  }

  /**
   * Build Prisma where input from filter conditions.
   */
  private buildWhereClause(filter: StudentsFilter): Prisma.StudentWhereInput {
    const where: Prisma.StudentWhereInput = {
      deletedAt: null,
    };

    if (filter.accessibleBranchIds !== null && filter.accessibleBranchIds !== undefined) {
      where.branchId = { in: filter.accessibleBranchIds };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.universityId) {
      where.universityId = filter.universityId;
    }

    if (filter.collegeId) {
      where.collegeId = filter.collegeId;
    }

    if (filter.courseId) {
      where.courseId = filter.courseId;
    }

    if (filter.academicSessionId) {
      where.academicSessionId = filter.academicSessionId;
    }

    if (filter.intakeId) {
      where.intakeId = filter.intakeId;
    }

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.gender) {
      where.gender = filter.gender;
    }

    if (filter.category) {
      where.category = filter.category;
    }

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    if (filter.search) {
      where.OR = [
        { studentCode: { contains: filter.search } },
        { firstName: { contains: filter.search } },
        { lastName: { contains: filter.search } },
        { phone: { contains: filter.search } },
        { email: { contains: filter.search } },
      ];
    }

    return where;
  }

  /**
   * List students with filtering, search, and pagination.
   */
  async findAll(filter: StudentsFilter) {
    const where = this.buildWhereClause(filter);

    return prisma.student.findMany({
      where,
      include: {
        branch: {
          select: { id: true, name: true, code: true, city: true },
        },
        admissionBranch: {
          select: { id: true, name: true, code: true },
        },
        course: {
          select: { id: true, name: true, code: true, level: true },
        },
        university: {
          select: { id: true, name: true, code: true },
        },
        academicSession: {
          select: { id: true, name: true, code: true, year: true },
        },
        _count: {
          select: {
            documents: true,
            admissions: true,
            notes: true,
            addresses: true,
            guardians: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: filter.skip,
      take: filter.take,
    });
  }

  /**
   * Count total students matching filter.
   */
  async count(filter: StudentsFilter): Promise<number> {
    const where = this.buildWhereClause(filter);
    return prisma.student.count({ where });
  }

  /**
   * Find single student by ID (including 360-degree relation records).
   */
  async findById(id: string, includeFull = true) {
    return prisma.student.findFirst({
      where: { id, deletedAt: null },
      include: includeFull
        ? {
            branch: {
              select: { id: true, name: true, code: true, city: true, state: true },
            },
            admissionBranch: {
              select: { id: true, name: true, code: true, city: true },
            },
            university: {
              select: { id: true, name: true, code: true, type: true, country: true },
            },
            college: {
              select: { id: true, name: true, code: true, city: true },
            },
            course: {
              select: { id: true, name: true, code: true, level: true, duration: true, durationUnit: true },
            },
            academicSession: {
              select: { id: true, name: true, code: true, year: true, startDate: true, endDate: true },
            },
            intake: {
              select: { id: true, name: true, code: true, startDate: true, status: true },
            },
            user: {
              select: { id: true, firstName: true, lastName: true, email: true, isActive: true },
            },
            addresses: {
              orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
            },
            guardians: {
              orderBy: [{ isPrimary: 'desc' }, { isEmergencyContact: 'desc' }, { createdAt: 'asc' }],
            },
            academicHistory: {
              orderBy: { yearOfPassing: 'desc' },
            },
            documents: {
              include: {
                verifiedBy: {
                  select: { id: true, firstName: true, lastName: true, email: true },
                },
              },
              orderBy: { uploadedAt: 'desc' },
            },
            branchTransfers: {
              include: {
                fromBranch: { select: { id: true, name: true, code: true } },
                toBranch: { select: { id: true, name: true, code: true } },
                transferredBy: { select: { id: true, firstName: true, lastName: true } },
              },
              orderBy: { transferredAt: 'desc' },
            },
            notes: {
              include: {
                author: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
              orderBy: { createdAt: 'desc' },
            },
            _count: {
              select: {
                documents: true,
                admissions: true,
                notes: true,
              },
            },
          }
        : {
            branch: { select: { id: true, name: true, code: true } },
          },
    });
  }

  /**
   * Find student by unique student code.
   */
  async findByStudentCode(studentCode: string) {
    return prisma.student.findFirst({
      where: { studentCode, deletedAt: null },
    });
  }

  /**
   * Find student by phone number in a specific branch.
   */
  async findByPhone(phone: string, branchId?: string) {
    return prisma.student.findFirst({
      where: {
        phone,
        ...(branchId ? { branchId } : {}),
        deletedAt: null,
      },
    });
  }

  /**
   * Find student by email address.
   */
  async findByEmail(email: string) {
    return prisma.student.findFirst({
      where: { email, deletedAt: null },
    });
  }

  /**
   * Find student by linked user ID.
   */
  async findByUserId(userId: string) {
    return prisma.student.findFirst({
      where: { userId, deletedAt: null },
    });
  }

  /**
   * Create student with atomic nested addresses, guardians, and academic history.
   */
  async createStudent(
    studentCode: string,
    dto: CreateStudentDto,
    branchId: string,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.student.create({
      data: {
        studentCode,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email ?? null,
        phone: dto.phone,
        alternatePhone: dto.alternatePhone ?? null,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        gender: dto.gender ?? null,
        bloodGroup: dto.bloodGroup ?? null,
        category: dto.category ?? null,
        photoUrl: dto.photoUrl ?? null,
        registrationDate: dto.registrationDate ? new Date(dto.registrationDate) : new Date(),
        admissionDate: dto.admissionDate ? new Date(dto.admissionDate) : null,
        branchId,
        admissionBranchId: dto.admissionBranchId ?? branchId,
        universityId: dto.universityId ?? null,
        collegeId: dto.collegeId ?? null,
        courseId: dto.courseId ?? null,
        academicSessionId: dto.academicSessionId ?? null,
        intakeId: dto.intakeId ?? null,
        status: 'registered',
        isActive: true,
        ...(dto.addresses && dto.addresses.length > 0 && {
          addresses: {
            create: dto.addresses.map((addr) => ({
              type: addr.type,
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2,
              city: addr.city,
              state: addr.state,
              country: addr.country ?? 'India',
              pincode: addr.pincode,
              isPrimary: addr.isPrimary ?? false,
            })),
          },
        }),
        ...(dto.guardians && dto.guardians.length > 0 && {
          guardians: {
            create: dto.guardians.map((g) => ({
              name: g.name,
              relationship: g.relationship,
              phone: g.phone,
              alternatePhone: g.alternatePhone,
              email: g.email,
              occupation: g.occupation,
              annualIncome: g.annualIncome,
              address: g.address ?? null,
              isPrimary: g.isPrimary ?? false,
              isEmergencyContact: g.isEmergencyContact ?? false,
            })),
          },
        }),
        ...(dto.academicHistory && dto.academicHistory.length > 0 && {
          academicHistory: {
            create: dto.academicHistory.map((ah) => ({
              level: ah.level,
              institution: ah.institution,
              boardOrUniversity: ah.boardOrUniversity,
              streamOrMajor: ah.streamOrMajor,
              subjects: ah.subjects ?? null,
              yearOfPassing: ah.yearOfPassing,
              percentageOrCgpa: ah.percentageOrCgpa,
              rollNumber: ah.rollNumber,
            })),
          },
        }),
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        admissionBranch: { select: { id: true, name: true, code: true } },
        addresses: true,
        guardians: true,
        academicHistory: true,
      },
    });
  }

  /**
   * Update student profile.
   */
  async update(id: string, dto: UpdateStudentDto) {
    return prisma.student.update({
      where: { id },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.alternatePhone !== undefined && { alternatePhone: dto.alternatePhone }),
        ...(dto.dateOfBirth !== undefined && {
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        }),
        ...(dto.gender !== undefined && { gender: dto.gender }),
        ...(dto.bloodGroup !== undefined && { bloodGroup: dto.bloodGroup }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.photoUrl !== undefined && { photoUrl: dto.photoUrl }),
        ...(dto.admissionDate !== undefined && {
          admissionDate: dto.admissionDate ? new Date(dto.admissionDate) : null,
        }),
        ...(dto.universityId !== undefined && { universityId: dto.universityId }),
        ...(dto.collegeId !== undefined && { collegeId: dto.collegeId }),
        ...(dto.courseId !== undefined && { courseId: dto.courseId }),
        ...(dto.academicSessionId !== undefined && { academicSessionId: dto.academicSessionId }),
        ...(dto.intakeId !== undefined && { intakeId: dto.intakeId }),
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
      },
    });
  }

  /**
   * Update student status and synchronized isActive flag.
   */
  async updateStatus(
    id: string,
    status: StudentStatus,
    isActive: boolean,
    client: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return client.student.update({
      where: { id },
      data: {
        status,
        isActive,
      },
    });
  }

  /**
   * Transfer student to another branch.
   */
  async transferBranch(
    studentId: string,
    fromBranchId: string,
    toBranchId: string,
    transferredById: string,
    reason: string,
  ) {
    return prisma.$transaction(async (tx) => {
      // 1. Create transfer record
      const transferRecord = await tx.studentBranchTransfer.create({
        data: {
          studentId,
          fromBranchId,
          toBranchId,
          transferredById,
          reason,
          status: 'completed',
        },
      });

      // 2. Update student current branch
      const updatedStudent = await tx.student.update({
        where: { id: studentId },
        data: {
          branchId: toBranchId,
          status: 'transferred',
        },
        include: {
          branch: { select: { id: true, name: true, code: true } },
          admissionBranch: { select: { id: true, name: true, code: true } },
        },
      });

      // 3. Migrate student's fee allocations and invoices to the new branch
      await tx.studentFeeAllocation.updateMany({
        where: { studentId },
        data: { branchId: toBranchId },
      });
      await tx.invoice.updateMany({
        where: { studentId },
        data: { branchId: toBranchId },
      });

      return { transferRecord, student: updatedStudent };
    });
  }

  /**
   * Get branch transfer history for a student.
   */
  async getTransferHistory(studentId: string) {
    return prisma.studentBranchTransfer.findMany({
      where: { studentId },
      include: {
        fromBranch: { select: { id: true, name: true, code: true, city: true } },
        toBranch: { select: { id: true, name: true, code: true, city: true } },
        transferredBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { transferredAt: 'desc' },
    });
  }

  /**
   * Soft-delete student.
   */
  async softDelete(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.student.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }

  /**
   * Restore soft-deleted student.
   */
  async restore(id: string, client: Prisma.TransactionClient | typeof prisma = prisma) {
    return client.student.update({
      where: { id },
      data: {
        deletedAt: null,
        isActive: true,
      },
    });
  }

  /**
   * Link or unlink student user account.
   */
  async linkUser(id: string, userId: string | null) {
    return prisma.student.update({
      where: { id },
      data: { userId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  /**
   * Aggregates live student dashboard metrics.
   */
  async getDashboardMetrics(accessibleBranchIds?: string[] | null) {
    const baseWhere: Prisma.StudentWhereInput = {
      deletedAt: null,
      ...(accessibleBranchIds ? { branchId: { in: accessibleBranchIds } } : {}),
    };

    const [total, active, inactive, suspended, completed, branchGroups, courseGroups, recentStudents] =
      await Promise.all([
        prisma.student.count({ where: baseWhere }),
        prisma.student.count({ where: { ...baseWhere, status: 'active' } }),
        prisma.student.count({ where: { ...baseWhere, status: 'inactive' } }),
        prisma.student.count({ where: { ...baseWhere, status: 'suspended' } }),
        prisma.student.count({ where: { ...baseWhere, status: 'completed' } }),
        prisma.student.groupBy({
          by: ['branchId'],
          where: baseWhere,
          _count: { id: true },
        }),
        prisma.student.groupBy({
          by: ['courseId'],
          where: { ...baseWhere, courseId: { not: null } },
          _count: { id: true },
        }),
        prisma.student.findMany({
          where: baseWhere,
          select: {
            id: true,
            studentCode: true,
            firstName: true,
            lastName: true,
            status: true,
            registrationDate: true,
            branch: { select: { id: true, name: true, code: true } },
            course: { select: { id: true, name: true, code: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
      ]);

    // Fetch branch names for branchGroups
    const branchIds = branchGroups.map((bg) => bg.branchId);
    const branches = await prisma.branch.findMany({
      where: { id: { in: branchIds } },
      select: { id: true, name: true },
    });
    const branchMap = new Map(branches.map((b) => [b.id, b.name]));

    const branchDistribution = branchGroups.map((bg) => ({
      branchId: bg.branchId,
      branchName: branchMap.get(bg.branchId) ?? 'Unknown Branch',
      count: bg._count.id,
    }));

    // Fetch course names for courseGroups
    const courseIds = courseGroups.map((cg) => cg.courseId!).filter(Boolean);
    const courses = await prisma.course.findMany({
      where: { id: { in: courseIds } },
      select: { id: true, name: true },
    });
    const courseMap = new Map(courses.map((c) => [c.id, c.name]));

    const courseDistribution = courseGroups.map((cg) => ({
      courseId: cg.courseId!,
      courseName: courseMap.get(cg.courseId!) ?? 'Unknown Course',
      count: cg._count.id,
    }));

    return {
      total,
      active,
      inactive,
      suspended,
      completed,
      branchDistribution,
      courseDistribution,
      recentStudents,
    };
  }

  /* ─── Sub-Resource: Addresses ──────────────────────────── */
  async getAddresses(studentId: string) {
    return prisma.studentAddress.findMany({
      where: { studentId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async findAddressById(addressId: string) {
    return prisma.studentAddress.findUnique({
      where: { id: addressId },
    });
  }

  async createAddress(studentId: string, dto: CreateStudentAddressDto) {
    return prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.studentAddress.updateMany({
          where: { studentId, type: dto.type, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      return tx.studentAddress.create({
        data: {
          studentId,
          type: dto.type,
          addressLine1: dto.addressLine1,
          addressLine2: dto.addressLine2,
          city: dto.city,
          state: dto.state,
          country: dto.country ?? 'India',
          pincode: dto.pincode,
          isPrimary: dto.isPrimary ?? false,
        },
      });
    });
  }

  async updateAddress(addressId: string, studentId: string, dto: UpdateStudentAddressDto) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.studentAddress.findUnique({ where: { id: addressId } });
      const targetType = dto.type ?? existing?.type;

      if (dto.isPrimary && targetType) {
        await tx.studentAddress.updateMany({
          where: { studentId, type: targetType, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      return tx.studentAddress.update({
        where: { id: addressId },
        data: {
          ...(dto.type !== undefined && { type: dto.type }),
          ...(dto.addressLine1 !== undefined && { addressLine1: dto.addressLine1 }),
          ...(dto.addressLine2 !== undefined && { addressLine2: dto.addressLine2 }),
          ...(dto.city !== undefined && { city: dto.city }),
          ...(dto.state !== undefined && { state: dto.state }),
          ...(dto.country !== undefined && { country: dto.country }),
          ...(dto.pincode !== undefined && { pincode: dto.pincode }),
          ...(dto.isPrimary !== undefined && { isPrimary: dto.isPrimary }),
        },
      });
    });
  }

  async deleteAddress(addressId: string) {
    return prisma.studentAddress.delete({
      where: { id: addressId },
    });
  }

  /* ─── Sub-Resource: Guardians ──────────────────────────── */
  async getGuardians(studentId: string) {
    return prisma.studentGuardian.findMany({
      where: { studentId },
      orderBy: [{ isPrimary: 'desc' }, { isEmergencyContact: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async findGuardianById(guardianId: string) {
    return prisma.studentGuardian.findUnique({
      where: { id: guardianId },
    });
  }

  async createGuardian(studentId: string, dto: CreateStudentGuardianDto) {
    return prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.studentGuardian.updateMany({
          where: { studentId, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      return tx.studentGuardian.create({
        data: {
          studentId,
          name: dto.name,
          relationship: dto.relationship,
          phone: dto.phone,
          alternatePhone: dto.alternatePhone,
          email: dto.email,
          occupation: dto.occupation,
          annualIncome: dto.annualIncome,
          address: dto.address ?? null,
          isPrimary: dto.isPrimary ?? false,
          isEmergencyContact: dto.isEmergencyContact ?? false,
        },
      });
    });
  }

  async updateGuardian(guardianId: string, studentId: string, dto: UpdateStudentGuardianDto) {
    return prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.studentGuardian.updateMany({
          where: { studentId, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      return tx.studentGuardian.update({
        where: { id: guardianId },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.relationship !== undefined && { relationship: dto.relationship }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.alternatePhone !== undefined && { alternatePhone: dto.alternatePhone }),
          ...(dto.email !== undefined && { email: dto.email }),
          ...(dto.occupation !== undefined && { occupation: dto.occupation }),
          ...(dto.annualIncome !== undefined && { annualIncome: dto.annualIncome }),
          ...(dto.address !== undefined && { address: dto.address }),
          ...(dto.isPrimary !== undefined && { isPrimary: dto.isPrimary }),
          ...(dto.isEmergencyContact !== undefined && { isEmergencyContact: dto.isEmergencyContact }),
        },
      });
    });
  }

  async deleteGuardian(guardianId: string) {
    return prisma.studentGuardian.delete({
      where: { id: guardianId },
    });
  }

  /* ─── Sub-Resource: Academic History ───────────────────── */
  async getAcademicHistory(studentId: string) {
    return prisma.studentAcademicHistory.findMany({
      where: { studentId },
      orderBy: { yearOfPassing: 'desc' },
    });
  }

  async findAcademicHistoryById(historyId: string) {
    return prisma.studentAcademicHistory.findUnique({
      where: { id: historyId },
    });
  }

  async createAcademicHistory(studentId: string, dto: CreateStudentAcademicHistoryDto) {
    return prisma.studentAcademicHistory.create({
      data: {
        studentId,
        level: dto.level,
        institution: dto.institution,
        boardOrUniversity: dto.boardOrUniversity,
        streamOrMajor: dto.streamOrMajor,
        subjects: dto.subjects ?? null,
        yearOfPassing: dto.yearOfPassing,
        percentageOrCgpa: dto.percentageOrCgpa,
        rollNumber: dto.rollNumber,
      },
    });
  }

  async updateAcademicHistory(historyId: string, dto: UpdateStudentAcademicHistoryDto) {
    return prisma.studentAcademicHistory.update({
      where: { id: historyId },
      data: {
        ...(dto.level !== undefined && { level: dto.level }),
        ...(dto.institution !== undefined && { institution: dto.institution }),
        ...(dto.boardOrUniversity !== undefined && { boardOrUniversity: dto.boardOrUniversity }),
        ...(dto.streamOrMajor !== undefined && { streamOrMajor: dto.streamOrMajor }),
        ...(dto.subjects !== undefined && { subjects: dto.subjects }),
        ...(dto.yearOfPassing !== undefined && { yearOfPassing: dto.yearOfPassing }),
        ...(dto.percentageOrCgpa !== undefined && { percentageOrCgpa: dto.percentageOrCgpa }),
        ...(dto.rollNumber !== undefined && { rollNumber: dto.rollNumber }),
      },
    });
  }

  async deleteAcademicHistory(historyId: string) {
    return prisma.studentAcademicHistory.delete({
      where: { id: historyId },
    });
  }

  /* ─── Sub-Resource: Documents ──────────────────────────── */
  async getDocuments(studentId: string) {
    return prisma.document.findMany({
      where: { studentId },
      include: {
        verifiedBy: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
      orderBy: { uploadedAt: 'desc' },
    });
  }

  async findDocumentById(docId: string) {
    return prisma.document.findUnique({
      where: { id: docId },
      include: {
        student: { select: { id: true, branchId: true } },
      },
    });
  }

  async createDocument(studentId: string, dto: CreateStudentDocumentDto) {
    return prisma.document.create({
      data: {
        studentId,
        name: dto.name,
        type: dto.type,
        filePath: dto.filePath,
        mimeType: dto.mimeType,
        size: dto.size,
        status: 'uploaded',
      },
    });
  }

  async verifyDocument(
    docId: string,
    status: 'verified' | 'rejected',
    verifiedById: string,
    rejectionReason?: string,
  ) {
    return prisma.document.update({
      where: { id: docId },
      data: {
        status,
        verifiedById,
        verifiedAt: new Date(),
        rejectionReason: status === 'rejected' ? (rejectionReason ?? null) : null,
      },
      include: {
        verifiedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async deleteDocument(docId: string) {
    return prisma.document.delete({
      where: { id: docId },
    });
  }

  /* ─── Sub-Resource: Notes ──────────────────────────────── */
  async getNotes(studentId: string, allowPrivate = true) {
    return prisma.studentNote.findMany({
      where: {
        studentId,
        ...(allowPrivate ? {} : { isPrivate: false }),
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findNoteById(noteId: string) {
    return prisma.studentNote.findUnique({
      where: { id: noteId },
      include: {
        student: { select: { id: true, branchId: true } },
      },
    });
  }

  async createNote(studentId: string, authorId: string, dto: CreateStudentNoteDto) {
    return prisma.studentNote.create({
      data: {
        studentId,
        authorId,
        title: dto.title,
        content: dto.content,
        category: dto.category ?? 'general',
        isPrivate: dto.isPrivate ?? false,
      },
      include: {
        author: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async updateNote(noteId: string, dto: UpdateStudentNoteDto) {
    return prisma.studentNote.update({
      where: { id: noteId },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.isPrivate !== undefined && { isPrivate: dto.isPrivate }),
      },
    });
  }

  async deleteNote(noteId: string) {
    return prisma.studentNote.delete({
      where: { id: noteId },
    });
  }
}

export const studentsRepository = new StudentsRepository();
