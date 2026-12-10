// src/modules/counselling/counselling.routes.ts
import { Router } from 'express';
import { counsellingController } from './counselling.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createCounsellingSchema, updateCounsellingSchema, counsellingIdSchema, counsellingFilterSchema } from './counselling.validation';

export const counsellingRouter = Router();

counsellingRouter.use(authenticate, resolveBranch);

counsellingRouter.route('/')
  .get(validate({ query: counsellingFilterSchema }), counsellingController.getAll)
  .post(validate({ body: createCounsellingSchema }), counsellingController.create);

counsellingRouter.route('/:id')
  .get(validate({ params: counsellingIdSchema }), counsellingController.getById)
  .patch(validate({ params: counsellingIdSchema, body: updateCounsellingSchema }), counsellingController.update)
  .delete(validate({ params: counsellingIdSchema }), counsellingController.delete);
