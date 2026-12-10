// src/modules/faqs/faqs.routes.ts
import { Router } from 'express';
import { faqsController } from './faqs.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createFaqsSchema, updateFaqsSchema, faqsIdSchema, faqsFilterSchema } from './faqs.validation';

export const faqsRouter = Router();

faqsRouter.use(authenticate, resolveBranch);

faqsRouter.route('/')
  .get(validate({ query: faqsFilterSchema }), faqsController.getAll)
  .post(validate({ body: createFaqsSchema }), faqsController.create);

faqsRouter.route('/:id')
  .get(validate({ params: faqsIdSchema }), faqsController.getById)
  .patch(validate({ params: faqsIdSchema, body: updateFaqsSchema }), faqsController.update)
  .delete(validate({ params: faqsIdSchema }), faqsController.delete);
