/**
 * 分页参数类型
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * 分页结果类型
 */
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * 解析分页参数
 */
export function parsePaginationParams(params: PaginationParams) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 20));
  const sortBy = params.sortBy || 'createdAt';
  const sortOrder = params.sortOrder || 'desc';

  const skip = (page - 1) * limit;

  return {
    skip,
    take: limit,
    page,
    limit,
    sortBy,
    sortOrder,
  };
}

/**
 * 构建分页结果
 */
export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

/**
 * 构建 Prisma 分页参数
 */
export function buildPrismaPagination(params: PaginationParams) {
  const { skip, take, sortBy, sortOrder } = parsePaginationParams(params);

  return {
    skip,
    take,
    orderBy: {
      [sortBy]: sortOrder,
    },
  };
}
