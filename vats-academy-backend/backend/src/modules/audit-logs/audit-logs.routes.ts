// src/modules/audit-logs/audit-logs.routes.ts
import { Router } from 'express';
import { auditLogsController } from './audit-logs.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createAuditLogsSchema, updateAuditLogsSchema, auditLogsIdSchema, auditLogsFilterSchema } from './audit-logs.validation';

export const auditLogsRouter = Router();

auditLogsRouter.use(authenticate, resolveBranch);

auditLogsRouter.route('/')
  .get(validate({ query: auditLogsFilterSchema }), auditLogsController.getAll)
  .post(validate({ body: createAuditLogsSchema }), auditLogsController.create);

auditLogsRouter.route('/:id')
  .get(validate({ params: auditLogsIdSchema }), auditLogsController.getById)
  .patch(validate({ params: auditLogsIdSchema, body: updateAuditLogsSchema }), auditLogsController.update)
  .delete(validate({ params: auditLogsIdSchema }), auditLogsController.delete);
