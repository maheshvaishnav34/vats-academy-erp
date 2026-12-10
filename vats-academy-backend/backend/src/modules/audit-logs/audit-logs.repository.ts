// src/modules/audit-logs/audit-logs.repository.ts
import { prisma } from '../../config/database';
import { AuditLogsFilter } from './audit-logs.types';

export class AuditLogsRepository {
  async findAll(filter: any): Promise<unknown[]> {
    const where: any = {};
    if (filter.search) {
      where.OR = [
        { action: { contains: filter.search } },
        { module: { contains: filter.search } },
        { targetId: { contains: filter.search } },
      ];
    }
    const page = Number(filter.page) || 1;
    const limit = Number(filter.limit) || 20;
    const skip = filter.skip ?? ((page - 1) * limit);
    const take = limit;

    return prisma.auditLog.findMany({
      where,
      skip: Math.max(0, Number(skip) || 0),
      take: Math.min(100, Math.max(1, Number(take) || 20)),
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }

  async findById(id: string): Promise<unknown> {
    return prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }

  async create(data: any): Promise<unknown> {
    return prisma.auditLog.create({ data });
  }

  async update(_id: string, _data: unknown): Promise<unknown> {
    throw new Error('Audit logs are immutable and cannot be updated');
  }

  async softDelete(_id: string): Promise<unknown> {
    throw new Error('Audit logs are immutable and cannot be deleted');
  }

  async count(filter: AuditLogsFilter): Promise<number> {
    const where: any = {};
    if (filter.search) {
      where.OR = [
        { action: { contains: filter.search } },
        { module: { contains: filter.search } },
        { targetId: { contains: filter.search } },
      ];
    }
    return prisma.auditLog.count({ where });
  }
}

export const auditLogsRepository = new AuditLogsRepository();
