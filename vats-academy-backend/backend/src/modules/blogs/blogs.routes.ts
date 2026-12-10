// src/modules/blogs/blogs.routes.ts
import { Router } from 'express';
import { blogsController } from './blogs.controller';
import { validate } from '../../middlewares/validate.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { resolveBranch } from '../../middlewares/branch.middleware';
import { createBlogsSchema, updateBlogsSchema, blogsIdSchema, blogsFilterSchema } from './blogs.validation';

export const blogsRouter = Router();

blogsRouter.use(authenticate, resolveBranch);

blogsRouter.route('/')
  .get(validate({ query: blogsFilterSchema }), blogsController.getAll)
  .post(validate({ body: createBlogsSchema }), blogsController.create);

blogsRouter.route('/:id')
  .get(validate({ params: blogsIdSchema }), blogsController.getById)
  .patch(validate({ params: blogsIdSchema, body: updateBlogsSchema }), blogsController.update)
  .delete(validate({ params: blogsIdSchema }), blogsController.delete);
