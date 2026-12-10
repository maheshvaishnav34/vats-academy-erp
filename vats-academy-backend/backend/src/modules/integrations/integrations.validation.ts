// ============================================================
//  src/modules/integrations/integrations.validation.ts
//  Zod validation schemas for Integrations module.
// ============================================================

import { z } from 'zod';

export const testWhatsAppSchema = z.object({
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  message: z.string().optional(),
  templateName: z.string().optional(),
  branchId: z.string().optional(),
});

export const testEmailSchema = z.object({
  email: z.string().email('Valid email address is required'),
  subject: z.string().optional(),
  branchId: z.string().optional(),
});

export const branchMapParamsSchema = z.object({
  branchId: z.string().min(1, 'Branch ID is required'),
});

export const testTriggerSchema = z.object({
  studentId: z.string().optional(),
  receiptId: z.string().optional(),
  branchId: z.string().optional(),
  amountDue: z.union([z.number(), z.string()]).optional(),
  dueDate: z.string().optional(),
});
