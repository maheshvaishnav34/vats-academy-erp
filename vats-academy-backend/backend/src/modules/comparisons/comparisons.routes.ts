// src/modules/comparisons/comparisons.routes.ts
import { Router } from 'express';
import { comparisonsController } from './comparisons.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createComparisonsSchema, updateComparisonsSchema, comparisonsIdSchema, comparisonsFilterSchema } from './comparisons.validation';

export const comparisonsRouter = Router();

comparisonsRouter.use(authenticate, resolveBranch);

comparisonsRouter.route('/')
  .get(validate({ query: comparisonsFilterSchema }), comparisonsController.getAll)
  .post(validate({ body: createComparisonsSchema }), comparisonsController.create);

comparisonsRouter.route('/:id')
  .get(validate({ params: comparisonsIdSchema }), comparisonsController.getById)
  .patch(validate({ params: comparisonsIdSchema, body: updateComparisonsSchema }), comparisonsController.update)
  .delete(validate({ params: comparisonsIdSchema }), comparisonsController.delete);
