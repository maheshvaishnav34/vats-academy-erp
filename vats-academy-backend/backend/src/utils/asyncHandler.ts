// ============================================================
//  src/utils/asyncHandler.ts
//  Wraps async Express route handlers to forward errors to
//  the global error middleware — eliminates try/catch boilerplate.
// ============================================================

import { Request, Response, NextFunction, RequestHandler } from 'express';

type AsyncFn = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/**
 * Wraps an async controller function and catches any rejected
 * promise, forwarding it to Express's next(err) handler.
 *
 * @example
 * router.get('/', asyncHandler(async (req, res) => {
 *   const data = await someService.getAll();
 *   res.json(ApiResponse.ok('Fetched', data));
 * }));
 */
export const asyncHandler =
  (fn: AsyncFn): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
