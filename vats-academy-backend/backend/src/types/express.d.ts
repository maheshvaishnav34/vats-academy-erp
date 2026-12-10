// ============================================================
//  src/types/express.d.ts
//  Augments the Express Request interface so TypeScript
//  recognises the properties we attach in middleware.
// ============================================================

import { JwtPayload } from '../services/token.service';

declare global {
  namespace Express {
    interface Request {
      /** Decoded JWT payload — attached by auth.middleware */
      user?: JwtPayload;

      /** Active branch ID — attached by branch.middleware */
      branchId?: string;

      /** Resolved permissions for the current user */
      permissions?: string[];
    }
  }
}

export {};
