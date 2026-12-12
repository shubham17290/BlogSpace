import { Router } from 'express';
import {
  createBlog,
  deleteBlog,
  getBlog,
  getBlogs,
  updateBlog,
} from '../controllers/blog.controller.js';
import { validateFields } from '../middleware/validate.middleware.js';

/**
 * Blog routes (Phase 06): reads are public; creating, editing and
 * deleting require a verified token (`requireAuth`, injected by
 * createApp) and ownership is enforced in the service from req.user.
 */
export function createBlogRouter(requireAuth) {
  const router = Router();

  router.get('/', getBlogs);
  router.get('/:id', getBlog);
  router.post('/', requireAuth, validateFields(['title', 'content', 'category']), createBlog);
  router.put('/:id', requireAuth, updateBlog);
  router.delete('/:id', requireAuth, deleteBlog);

  return router;
}
