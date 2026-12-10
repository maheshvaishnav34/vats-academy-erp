// src/modules/counselling/counselling.service.ts
import { counsellingRepository } from './counselling.repository';
import { CounsellingFilter } from './counselling.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class CounsellingService {
  async getAll(filter: CounsellingFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      counsellingRepository.findAll({ ...filter, ...pagination }),
      counsellingRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await counsellingRepository.findById(id);
    if (!record) throw ApiError.notFound('Counselling not found');
    return record;
  }
  async create(data: unknown) {
    return counsellingRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return counsellingRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return counsellingRepository.softDelete(id);
  }
}

export const counsellingService = new CounsellingService();
