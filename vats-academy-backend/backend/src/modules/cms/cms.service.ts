// src/modules/cms/cms.service.ts
import { cmsRepository } from './cms.repository';
import { CmsFilter } from './cms.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class CmsService {
  async getAll(filter: CmsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      cmsRepository.findAll({ ...filter, ...pagination }),
      cmsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await cmsRepository.findById(id);
    if (!record) throw ApiError.notFound('Cms not found');
    return record;
  }
  async create(data: unknown) {
    return cmsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return cmsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return cmsRepository.softDelete(id);
  }
}

export const cmsService = new CmsService();
