// src/modules/documents/documents.routes.ts
import { Router } from 'express';
import { documentsController } from './documents.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createDocumentsSchema, updateDocumentsSchema, documentsIdSchema, documentsFilterSchema } from './documents.validation';

export const documentsRouter = Router();

documentsRouter.use(authenticate, resolveBranch);

documentsRouter.route('/')
  .get(validate({ query: documentsFilterSchema }), documentsController.getAll)
  .post(validate({ body: createDocumentsSchema }), documentsController.create);

documentsRouter.route('/:id')
  .get(validate({ params: documentsIdSchema }), documentsController.getById)
  .patch(validate({ params: documentsIdSchema, body: updateDocumentsSchema }), documentsController.update)
  .delete(validate({ params: documentsIdSchema }), documentsController.delete);
