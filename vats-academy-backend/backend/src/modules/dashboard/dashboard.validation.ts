// ============================================================
//  src/modules/dashboard/dashboard.validation.ts
//  Validation schemas for the Dashboard module.
// ============================================================

import { z } from 'zod';

export const dashboardFilterSchema = z.object({
  branchId: z.string().optional(),
});
