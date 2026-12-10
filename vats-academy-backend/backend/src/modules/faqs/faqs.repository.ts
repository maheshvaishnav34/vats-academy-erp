// src/modules/faqs/faqs.repository.ts
import { prisma } from '../../config/database';
import { FaqsFilter } from './faqs.types';

export class FaqsRepository {
  async findAll(_filter: any): Promise<unknown[]> {
    // TODO: implement with pagination and branch isolation
    throw new Error('FaqsRepository.findAll — not implemented yet');
  }
  async findById(_id: string): Promise<unknown> {
    throw new Error('FaqsRepository.findById — not implemented yet');
  }
  async create(_data: unknown): Promise<unknown> {
    throw new Error('FaqsRepository.create — not implemented yet');
  }
  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('FaqsRepository.update — not implemented yet');
  }
  async softDelete(_id: string): Promise<unknown> {
    throw new Error('FaqsRepository.softDelete — not implemented yet');
  }
  async count(_filter: FaqsFilter): Promise<number> {
    throw new Error('FaqsRepository.count — not implemented yet');
  }
}

export const faqsRepository = new FaqsRepository();
