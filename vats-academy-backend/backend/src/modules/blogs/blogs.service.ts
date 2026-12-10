// src/modules/blogs/blogs.service.ts
import { blogsRepository } from './blogs.repository';
import { BlogsFilter } from './blogs.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class BlogsService {
  async getAll(filter: BlogsFilter) {
    const pagination = parsePagination(filter);
    const [data, total] = await Promise.all([
      blogsRepository.findAll({ ...filter, ...pagination }),
      blogsRepository.count(filter),
    ]);
    return { data, meta: buildPaginationMeta(total, pagination) };
  }
  async getById(id: string) {
    const record = await blogsRepository.findById(id);
    if (!record) throw ApiError.notFound('Blogs not found');
    return record;
  }
  async create(data: unknown) {
    return blogsRepository.create(data);
  }
  async update(id: string, data: unknown) {
    await this.getById(id);
    return blogsRepository.update(id, data);
  }
  async delete(id: string) {
    await this.getById(id);
    return blogsRepository.softDelete(id);
  }
}

export const blogsService = new BlogsService();
