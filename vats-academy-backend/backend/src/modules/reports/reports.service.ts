// ============================================================
//  src/modules/reports/reports.service.ts
//  Business logic for Centralized Reporting and CSV/Excel exports.
// ============================================================

import { reportsRepository } from './reports.repository';
import {
  StudentReportFilter,
  AdmissionReportFilter,
  FinanceReportFilter,
  OperationsReportFilter,
  CreateExportJobDto,
} from './reports.types';
import { generateCsv } from '../../utils/spreadsheet';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';
import fs from 'fs';
import path from 'path';

export class ReportsService {
  // ─── Student Reports ──────────────────────────────────────
  async getStudentReport(query: StudentReportFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, students, statusDistribution } = await reportsRepository.getStudentReport(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      students,
      statusDistribution,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async exportStudentsCsv(query: StudentReportFilter, authorizedBranches?: string[] | null): Promise<string> {
    const { students } = await reportsRepository.getStudentReport(
      {
        ...query,
        page: 1,
        limit: 5000,
      },
      authorizedBranches,
    );

    const headers = [
      'Student Code',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Status',
      'Branch Code',
      'Branch Name',
      'Course',
      'Academic Session',
      'Registration Date',
    ];

    const rows = students.map((s) => [
      s.studentCode,
      s.firstName,
      s.lastName,
      s.email ?? '',
      s.phone,
      s.status,
      s.branch?.code ?? '',
      s.branch?.name ?? '',
      s.course?.name ?? '',
      s.academicSession?.name ?? '',
      s.registrationDate ? s.registrationDate.toISOString().slice(0, 10) : '',
    ]);

    return generateCsv(headers, rows);
  }

  // ─── Admission CRM Reports ────────────────────────────────
  async getAdmissionReport(query: AdmissionReportFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, leads, sourceBreakdown, statusBreakdown } = await reportsRepository.getAdmissionReport(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      leads,
      sourceBreakdown,
      statusBreakdown,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async exportAdmissionsCsv(query: AdmissionReportFilter, authorizedBranches?: string[] | null): Promise<string> {
    const { leads } = await reportsRepository.getAdmissionReport(
      {
        ...query,
        page: 1,
        limit: 5000,
      },
      authorizedBranches,
    );

    const headers = [
      'Lead No',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Source',
      'Status',
      'Priority',
      'Branch',
      'Assigned Counsellor',
      'Created At',
    ];

    const rows = leads.map((l) => [
      l.leadNo,
      l.firstName,
      l.lastName,
      l.email ?? '',
      l.phone,
      l.source,
      l.status,
      l.priority,
      l.branch?.name ?? '',
      l.assignedTo ? `${l.assignedTo.firstName} ${l.assignedTo.lastName}` : 'Unassigned',
      l.createdAt.toISOString().slice(0, 10),
    ]);

    return generateCsv(headers, rows);
  }

  // ─── Financial Reports ────────────────────────────────────
  async getFinanceReport(query: FinanceReportFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { totalPayments, payments, methodBreakdown, agingSummary } = await reportsRepository.getFinanceReport(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      payments,
      methodBreakdown,
      agingSummary,
      meta: buildPaginationMeta(totalPayments, pagination),
    };
  }

  async exportFinancesCsv(query: FinanceReportFilter, authorizedBranches?: string[] | null): Promise<string> {
    const { payments } = await reportsRepository.getFinanceReport(
      {
        ...query,
        page: 1,
        limit: 5000,
      },
      authorizedBranches,
    );

    const headers = [
      'Payment No',
      'Receipt No',
      'Student Code',
      'Student Name',
      'Amount',
      'Currency',
      'Method',
      'Status',
      'Branch',
      'Payment Date',
    ];

    const rows = payments.map((p) => [
      p.paymentNo,
      p.receipt?.receiptNo ?? '',
      p.student?.studentCode ?? '',
      p.student ? `${p.student.firstName} ${p.student.lastName}` : '',
      Number(p.amount),
      p.currency,
      p.method,
      p.status,
      p.branch?.name ?? '',
      p.paymentDate.toISOString().slice(0, 10),
    ]);

    return generateCsv(headers, rows);
  }

  // ─── Operational Reports ──────────────────────────────────
  async getOperationsReport(query: OperationsReportFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, logs } = await reportsRepository.getOperationsReport(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      logs,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  // ─── Asynchronous Export Jobs ─────────────────────────────
  async createExportJob(dto: CreateExportJobDto, userId: string, authorizedBranches?: string[] | null) {
    if (authorizedBranches && authorizedBranches.length > 0 && dto.branchId && !authorizedBranches.includes(dto.branchId)) {
      throw ApiError.forbidden('You do not have access to export data for this branch');
    }

    const fileName = `${dto.reportType}-export-${Date.now()}.${dto.format ?? 'csv'}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const job = await reportsRepository.createExportJob({
      reportType: dto.reportType,
      format: dto.format ?? 'csv',
      fileName,
      requestedById: userId,
      branchId: dto.branchId,
      expiresAt,
    });

    // Run export generation in background
    setImmediate(async () => {
      try {
        let csvContent = '';
        if (dto.reportType === 'students') {
          csvContent = await this.exportStudentsCsv({ branchId: dto.branchId }, authorizedBranches);
        } else if (dto.reportType === 'admissions') {
          csvContent = await this.exportAdmissionsCsv({ branchId: dto.branchId }, authorizedBranches);
        } else if (dto.reportType === 'finances') {
          csvContent = await this.exportFinancesCsv({ branchId: dto.branchId }, authorizedBranches);
        }

        const exportDir = path.resolve(process.cwd(), 'uploads/exports');
        if (!fs.existsSync(exportDir)) {
          fs.mkdirSync(exportDir, { recursive: true });
        }

        const filePath = path.join(exportDir, fileName);
        fs.writeFileSync(filePath, csvContent, 'utf-8');

        const rowCount = csvContent.split('\n').length - 1;
        const fileSize = Buffer.byteLength(csvContent, 'utf-8');

        await reportsRepository.updateExportJob(job.id, {
          status: 'completed',
          filePath,
          fileSize,
          rowCount,
          completedAt: new Date(),
        });
      } catch (err) {
        await reportsRepository.updateExportJob(job.id, {
          status: 'failed',
          errorReason: (err as Error).message,
        });
      }
    });

    return job;
  }

  async getExportJob(id: string, userId: string, authorizedBranches?: string[] | null) {
    const job = await reportsRepository.findExportJobById(id);
    if (!job) {
      throw ApiError.notFound('Export job not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && job.branchId && !authorizedBranches.includes(job.branchId)) {
      throw ApiError.forbidden('You do not have permission to view this export job');
    }

    return job;
  }
}

export const reportsService = new ReportsService();
