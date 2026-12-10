// src/modules/audit-logs/audit-logs.service.ts
import { auditLogsRepository } from './audit-logs.repository';
import { AuditLogsFilter } from './audit-logs.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class AuditLogsService {
  async getAll(filter: AuditLogsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      auditLogsRepository.findAll({ ...filter, ...pagination }),
      auditLogsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await auditLogsRepository.findById(id);
    if (!record) throw ApiError.notFound('AuditLogs not found');
    return record;
  }
  async create(data: unknown) {
    return auditLogsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return auditLogsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return auditLogsRepository.softDelete(id);
  }
}

export const auditLogsService = new AuditLogsService();
