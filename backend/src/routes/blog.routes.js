import { Router } from 'express';
import {
  createBlog,
  deleteBlog,
  getBlog,
  getBlogs,
  updateBlog,
} from '../controllers/blog.controller.js';
import { validateFields } from '../middleware/validate.middleware.js';

const router = Router();

router.get('/', getBlogs);
router.get('/:id', getBlog);
router.post('/', validateFields(['title', 'content', 'category']), createBlog);
router.put('/:id', updateBlog);
router.delete('/:id', deleteBlog);

export default router;
