// src/modules/comparisons/comparisons.repository.ts
import { prisma } from '../../config/database';
import { ComparisonsFilter } from './comparisons.types';

export class ComparisonsRepository {
  async findAll(_filter: any): Promise<unknown[]> {
    // TODO: implement with pagination and branch isolation
    throw new Error('ComparisonsRepository.findAll — not implemented yet');
  }
  async findById(_id: string): Promise<unknown> {
    throw new Error('ComparisonsRepository.findById — not implemented yet');
  }
  async create(_data: unknown): Promise<unknown> {
    throw new Error('ComparisonsRepository.create — not implemented yet');
  }
  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('ComparisonsRepository.update — not implemented yet');
  }
  async softDelete(_id: string): Promise<unknown> {
    throw new Error('ComparisonsRepository.softDelete — not implemented yet');
  }
  async count(_filter: ComparisonsFilter): Promise<number> {
    throw new Error('ComparisonsRepository.count — not implemented yet');
  }
}

export const comparisonsRepository = new ComparisonsRepository();
