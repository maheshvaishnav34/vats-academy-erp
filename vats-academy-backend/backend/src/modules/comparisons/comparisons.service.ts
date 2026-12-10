// src/modules/comparisons/comparisons.service.ts
import { comparisonsRepository } from './comparisons.repository';
import { ComparisonsFilter } from './comparisons.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class ComparisonsService {
  async getAll(filter: ComparisonsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      comparisonsRepository.findAll({ ...filter, ...pagination }),
      comparisonsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await comparisonsRepository.findById(id);
    if (!record) throw ApiError.notFound('Comparisons not found');
    return record;
  }
  async create(data: unknown) {
    return comparisonsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return comparisonsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return comparisonsRepository.softDelete(id);
  }
}

export const comparisonsService = new ComparisonsService();
