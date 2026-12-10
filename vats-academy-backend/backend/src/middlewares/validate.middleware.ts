// ============================================================
//  src/middlewares/validate.middleware.ts
//  Zod schema validation for req.body, req.params, req.query.
//  Usage: router.post('/', validate(mySchema), controller)
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

interface ValidateTarget {
  body?: ZodSchema;
  params?: ZodSchema;
  query?: ZodSchema;
}

/**
 * Returns an Express middleware that validates request data
 * against the provided Zod schemas. Passes ZodError to
 * the global error handler on failure.
 */
export const validate =
  (schemas: ValidateTarget) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as typeof req.query;
      }
      next();
    } catch (err) {
      next(err); // ZodError → errorMiddleware
    }
  };
