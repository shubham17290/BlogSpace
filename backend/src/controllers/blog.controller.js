import { blogService } from '../services/blog.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

// HTTP layer only: parse request → service → envelope. Validation of
// business rules and 404/403 decisions live in the service; thrown
// ApiErrors are forwarded by Express 5 to the centralized error handler.
// `req.user` is populated by auth middleware from Phase 05; until then
// mutations pass null (no authenticated context) to the service.

function queryString(value) {
  return typeof value === 'string' ? value : '';
}

export async function getBlogs(req, res) {
  const blogs = await blogService.list({
    search: queryString(req.query.search),
    category: queryString(req.query.category),
  });
  sendSuccess(res, { message: 'Blogs retrieved successfully', data: blogs });
}

export async function getBlog(req, res) {
  const blog = await blogService.getById(req.params.id);
  sendSuccess(res, { message: 'Blog retrieved successfully', data: blog });
}

export async function createBlog(req, res) {
  const blog = await blogService.create(req.body ?? {});
  sendSuccess(res, { statusCode: 201, message: 'Blog created successfully', data: blog });
}

export async function updateBlog(req, res) {
  const blog = await blogService.update(req.params.id, req.body ?? {}, req.user?.id ?? null);
  sendSuccess(res, { message: 'Blog updated successfully', data: blog });
}

export async function deleteBlog(req, res) {
  const result = await blogService.remove(req.params.id, req.user?.id ?? null);
  sendSuccess(res, { message: 'Blog deleted successfully', data: result });
}
