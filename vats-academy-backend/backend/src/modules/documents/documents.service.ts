// src/modules/documents/documents.service.ts
import { documentsRepository } from './documents.repository';
import { DocumentsFilter } from './documents.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class DocumentsService {
  async getAll(filter: DocumentsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      documentsRepository.findAll({ ...filter, ...pagination }),
      documentsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await documentsRepository.findById(id);
    if (!record) throw ApiError.notFound('Documents not found');
    return record;
  }
  async create(data: unknown) {
    return documentsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return documentsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return documentsRepository.softDelete(id);
  }
}

export const documentsService = new DocumentsService();
