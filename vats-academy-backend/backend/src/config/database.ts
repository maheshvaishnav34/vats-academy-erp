// ============================================================
//  src/config/database.ts
//  Prisma Client singleton — reuse across the entire app.
//  In development, attach to global to survive hot-reloads.
// ============================================================

import { PrismaClient } from '@prisma/client';
import { env } from './env';

declare global {
  // Allow global augmentation only in non-production
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

const createPrismaClient = (): PrismaClient => {
  return new PrismaClient({
    log:
      env.NODE_ENV === 'development'
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
    errorFormat: 'pretty',
  });
};

export const prisma: PrismaClient =
  env.NODE_ENV === 'production'
    ? createPrismaClient()
    : (global.__prisma ?? (global.__prisma = createPrismaClient()));

// Graceful shutdown helper — call in server.ts
export const disconnectDatabase = async (): Promise<void> => {
  await prisma.$disconnect();
};
