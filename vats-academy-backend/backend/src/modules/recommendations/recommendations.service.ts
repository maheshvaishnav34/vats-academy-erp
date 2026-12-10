// src/modules/recommendations/recommendations.service.ts
import { recommendationsRepository } from './recommendations.repository';
import { RecommendationsFilter } from './recommendations.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class RecommendationsService {
  async getAll(filter: RecommendationsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      recommendationsRepository.findAll({ ...filter, ...pagination }),
      recommendationsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await recommendationsRepository.findById(id);
    if (!record) throw ApiError.notFound('Recommendations not found');
    return record;
  }
  async create(data: unknown) {
    return recommendationsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return recommendationsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return recommendationsRepository.softDelete(id);
  }
}

export const recommendationsService = new RecommendationsService();
