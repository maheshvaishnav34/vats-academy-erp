// src/modules/cms/cms.routes.ts
import { Router } from 'express';
import { cmsController } from './cms.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createCmsSchema, updateCmsSchema, cmsIdSchema, cmsFilterSchema } from './cms.validation';

export const cmsRouter = Router();

cmsRouter.use(authenticate, resolveBranch);

cmsRouter.route('/')
  .get(validate({ query: cmsFilterSchema }), cmsController.getAll)
  .post(validate({ body: createCmsSchema }), cmsController.create);

cmsRouter.route('/:id')
  .get(validate({ params: cmsIdSchema }), cmsController.getById)
  .patch(validate({ params: cmsIdSchema, body: updateCmsSchema }), cmsController.update)
  .delete(validate({ params: cmsIdSchema }), cmsController.delete);
