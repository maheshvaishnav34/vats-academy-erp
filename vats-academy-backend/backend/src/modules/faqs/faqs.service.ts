// src/modules/faqs/faqs.service.ts
import { faqsRepository } from './faqs.repository';
import { FaqsFilter } from './faqs.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class FaqsService {
  async getAll(filter: FaqsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      faqsRepository.findAll({ ...filter, ...pagination }),
      faqsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await faqsRepository.findById(id);
    if (!record) throw ApiError.notFound('Faqs not found');
    return record;
  }
  async create(data: unknown) {
    return faqsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return faqsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return faqsRepository.softDelete(id);
  }
}

export const faqsService = new FaqsService();
