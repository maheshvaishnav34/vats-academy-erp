// src/modules/cms/cms.repository.ts
import { prisma } from '../../config/database';
import { CmsFilter } from './cms.types';

export class CmsRepository {
  async findAll(_filter: any): Promise<unknown[]> {
    // TODO: implement with pagination and branch isolation
    throw new Error('CmsRepository.findAll — not implemented yet');
  }
  async findById(_id: string): Promise<unknown> {
    throw new Error('CmsRepository.findById — not implemented yet');
  }
  async create(_data: unknown): Promise<unknown> {
    throw new Error('CmsRepository.create — not implemented yet');
  }
  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('CmsRepository.update — not implemented yet');
  }
  async softDelete(_id: string): Promise<unknown> {
    throw new Error('CmsRepository.softDelete — not implemented yet');
  }
  async count(_filter: CmsFilter): Promise<number> {
    throw new Error('CmsRepository.count — not implemented yet');
  }
}

export const cmsRepository = new CmsRepository();
