// ============================================================
//  src/utils/ApiResponse.ts
//  Standardised API success response shape.
//  Every controller must use this — never send raw res.json().
// ============================================================

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponseShape<T = unknown> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export class ApiResponse<T = unknown> {
  public readonly success = true as const;
  public readonly statusCode: number;
  public readonly message: string;
  public readonly data: T;
  public readonly meta?: PaginationMeta;
  public readonly timestamp: string;

  constructor(statusCode: number, message: string, data: T, meta?: PaginationMeta) {
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    this.meta = meta;
    this.timestamp = new Date().toISOString();
  }

  /** Convenience factories */
  static ok<T>(message: string, data: T, meta?: PaginationMeta): ApiResponse<T> {
    return new ApiResponse(200, message, data, meta);
  }

  static created<T>(message: string, data: T): ApiResponse<T> {
    return new ApiResponse(201, message, data);
  }

  static noContent(message = 'No content'): ApiResponse<null> {
    return new ApiResponse(204, message, null);
  }
}
