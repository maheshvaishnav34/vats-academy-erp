// src/modules/documents/documents.repository.ts
import { prisma } from '../../config/database';
import { DocumentsFilter } from './documents.types';

export class DocumentsRepository {
  async findAll(_filter: any): Promise<unknown[]> {
    // TODO: implement with pagination and branch isolation
    throw new Error('DocumentsRepository.findAll — not implemented yet');
  }
  async findById(_id: string): Promise<unknown> {
    throw new Error('DocumentsRepository.findById — not implemented yet');
  }
  async create(_data: unknown): Promise<unknown> {
    throw new Error('DocumentsRepository.create — not implemented yet');
  }
  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('DocumentsRepository.update — not implemented yet');
  }
  async softDelete(_id: string): Promise<unknown> {
    throw new Error('DocumentsRepository.softDelete — not implemented yet');
  }
  async count(_filter: DocumentsFilter): Promise<number> {
    throw new Error('DocumentsRepository.count — not implemented yet');
  }
}

export const documentsRepository = new DocumentsRepository();
