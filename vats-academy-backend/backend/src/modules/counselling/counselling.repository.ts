// src/modules/counselling/counselling.repository.ts
import { prisma } from '../../config/database';
import { CounsellingFilter } from './counselling.types';

export class CounsellingRepository {
  async findAll(_filter: any): Promise<unknown[]> {
    // TODO: implement with pagination and branch isolation
    throw new Error('CounsellingRepository.findAll — not implemented yet');
  }
  async findById(_id: string): Promise<unknown> {
    throw new Error('CounsellingRepository.findById — not implemented yet');
  }
  async create(_data: unknown): Promise<unknown> {
    throw new Error('CounsellingRepository.create — not implemented yet');
  }
  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('CounsellingRepository.update — not implemented yet');
  }
  async softDelete(_id: string): Promise<unknown> {
    throw new Error('CounsellingRepository.softDelete — not implemented yet');
  }
  async count(_filter: CounsellingFilter): Promise<number> {
    throw new Error('CounsellingRepository.count — not implemented yet');
  }
}

export const counsellingRepository = new CounsellingRepository();
