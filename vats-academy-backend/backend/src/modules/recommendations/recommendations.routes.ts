// src/modules/recommendations/recommendations.routes.ts
import { Router } from 'express';
import { recommendationsController } from './recommendations.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createRecommendationsSchema, updateRecommendationsSchema, recommendationsIdSchema, recommendationsFilterSchema } from './recommendations.validation';

export const recommendationsRouter = Router();

recommendationsRouter.use(authenticate, resolveBranch);

recommendationsRouter.route('/')
  .get(validate({ query: recommendationsFilterSchema }), recommendationsController.getAll)
  .post(validate({ body: createRecommendationsSchema }), recommendationsController.create);

recommendationsRouter.route('/:id')
  .get(validate({ params: recommendationsIdSchema }), recommendationsController.getById)
  .patch(validate({ params: recommendationsIdSchema, body: updateRecommendationsSchema }), recommendationsController.update)
  .delete(validate({ params: recommendationsIdSchema }), recommendationsController.delete);
