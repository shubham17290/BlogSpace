import { sendSuccess } from '../utils/apiResponse.js';

// HTTP layer only: parse request → service → envelope. Validation of
// business rules and 404/403 decisions live in the service; thrown
// ApiErrors are forwarded by Express 5 to the centralized error handler.
// The service instance is injected by createApp (app.locals.blogService)
// so tests can bind a temp-file store. `req.user` is populated by auth
// middleware from Phase 05; until then mutations pass null.

function queryString(value) {
  return typeof value === 'string' ? value : '';
}

export async function getBlogs(req, res) {
  const blogs = await req.app.locals.blogService.list({
    search: queryString(req.query.search),
    category: queryString(req.query.category),
  });
  sendSuccess(res, { message: 'Blogs retrieved successfully', data: blogs });
}

export async function getBlog(req, res) {
  const blog = await req.app.locals.blogService.getById(req.params.id);
  sendSuccess(res, { message: 'Blog retrieved successfully', data: blog });
}

export async function createBlog(req, res) {
  const blog = await req.app.locals.blogService.create(req.body ?? {});
  sendSuccess(res, { statusCode: 201, message: 'Blog created successfully', data: blog });
}

export async function updateBlog(req, res) {
  const blog = await req.app.locals.blogService.update(req.params.id, req.body ?? {}, req.user?.id ?? null);
  sendSuccess(res, { message: 'Blog updated successfully', data: blog });
}

export async function deleteBlog(req, res) {
  const result = await req.app.locals.blogService.remove(req.params.id, req.user?.id ?? null);
  sendSuccess(res, { message: 'Blog deleted successfully', data: result });
}
