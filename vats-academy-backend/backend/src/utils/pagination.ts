// ============================================================
//  src/utils/pagination.ts
//  Offset-based pagination helpers used by all list endpoints.
// ============================================================

import { APP_CONFIG } from '../config/app.config';
import { PaginationMeta } from './ApiResponse';

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PrismaSkipTake {
  skip: number;
  take: number;
}

/**
 * Parses raw query params into validated page/limit numbers.
 */
export const parsePagination = (
  query: PaginationQuery | Record<string, unknown>,
): Required<PaginationQuery> => {
  const q = query as Record<string, unknown>;
  const page = Math.max(1, Number(q['page']) || APP_CONFIG.PAGINATION.DEFAULT_PAGE);
  const limit = Math.min(
    APP_CONFIG.PAGINATION.MAX_LIMIT,
    Math.max(1, Number(q['limit']) || APP_CONFIG.PAGINATION.DEFAULT_LIMIT),
  );
  return { page, limit };
};

/**
 * Converts page/limit to Prisma skip/take values.
 */
export const toPrismaSkipTake = ({ page, limit }: Required<PaginationQuery>): PrismaSkipTake => ({
  skip: (page - 1) * limit,
  take: limit,
});

/**
 * Builds the pagination meta object for ApiResponse.
 */
export const buildPaginationMeta = (
  total: number,
  { page, limit }: Required<PaginationQuery>,
): PaginationMeta => {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};
