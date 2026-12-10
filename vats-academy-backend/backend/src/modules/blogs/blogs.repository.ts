// src/modules/blogs/blogs.repository.ts
import { prisma } from '../../config/database';
import { BlogsFilter } from './blogs.types';

export class BlogsRepository {
  async findAll(_filter: any): Promise<unknown[]> {
    // TODO: implement with pagination and branch isolation
    throw new Error('BlogsRepository.findAll — not implemented yet');
  }
  async findById(_id: string): Promise<unknown> {
    throw new Error('BlogsRepository.findById — not implemented yet');
  }
  async create(_data: unknown): Promise<unknown> {
    throw new Error('BlogsRepository.create — not implemented yet');
  }
  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('BlogsRepository.update — not implemented yet');
  }
  async softDelete(_id: string): Promise<unknown> {
    throw new Error('BlogsRepository.softDelete — not implemented yet');
  }
  async count(_filter: BlogsFilter): Promise<number> {
    throw new Error('BlogsRepository.count — not implemented yet');
  }
}

export const blogsRepository = new BlogsRepository();
