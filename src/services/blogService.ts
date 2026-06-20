import { apiGet, apiPost, apiPut, apiDelete, buildQuery, getToken, getBaseUrl } from '../lib/apiClient';
import type { AdminBlogPost, BlogCategory, BlogPost } from '../types/api';

export interface BlogListResponse {
  posts: BlogPost[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}

export async function getBlogPosts(
  page = 1,
  perPage = 12,
  categorySlug?: string
): Promise<BlogListResponse> {
  return apiGet<BlogListResponse>(
    `/blog/posts${buildQuery({ page, per_page: perPage, category: categorySlug || undefined })}`
  );
}

export async function getBlogPost(slug: string): Promise<BlogPost & { content: string }> {
  const data = await apiGet<{ post: BlogPost & { content: string } }>(`/blog/posts/${encodeURIComponent(slug)}`);
  return data.post;
}

export async function recordBlogView(slug: string): Promise<{ view_count: number }> {
  return apiPost<{ view_count: number }>(`/blog/posts/${encodeURIComponent(slug)}/view`);
}

export async function uploadBlogCover(file: File, slug: string): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('cover', file);
  formData.append('slug', slug);

  const token = getToken();
  const response = await fetch(`${getBaseUrl()}/admin/blog/cover`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.error || `HTTP ${response.status}`);
  }

  return data as { url: string };
}

export async function getBlogCategories(): Promise<BlogCategory[]> {
  const data = await apiGet<{ categories: BlogCategory[] }>('/blog/categories');
  return data.categories;
}

export async function getAdminBlogPosts(): Promise<AdminBlogPost[]> {
  const data = await apiGet<{ posts: AdminBlogPost[] }>('/admin/blog/posts', true);
  return data.posts;
}

export async function getAdminBlogCategories(): Promise<BlogCategory[]> {
  const data = await apiGet<{ categories: BlogCategory[] }>('/admin/blog/categories', true);
  return data.categories;
}

export async function createBlogCategory(data: { name: string; slug?: string }): Promise<{ id: number }> {
  return apiPost('/admin/blog/categories', data, true);
}

export async function updateBlogCategory(
  id: number,
  data: Partial<{ name: string; slug: string }>
): Promise<void> {
  await apiPut(`/admin/blog/categories/${id}`, data, true);
}

export async function deleteBlogCategory(id: number): Promise<void> {
  await apiDelete(`/admin/blog/categories/${id}`, true);
}

export async function createBlogPost(
  data: Pick<AdminBlogPost, 'title' | 'content' | 'excerpt' | 'cover_image' | 'status'> & {
    slug?: string;
    published_at?: string | null;
    category_id?: number | null;
  }
): Promise<{ id: number }> {
  return apiPost('/admin/blog/posts', data, true);
}

export async function updateBlogPost(
  id: number,
  data: Partial<
    Pick<AdminBlogPost, 'title' | 'slug' | 'content' | 'excerpt' | 'cover_image' | 'status' | 'category_id'> & {
      published_at?: string | null;
    }
  >
): Promise<void> {
  await apiPut(`/admin/blog/posts/${id}`, data, true);
}

export async function deleteBlogPost(id: number): Promise<void> {
  await apiDelete(`/admin/blog/posts/${id}`, true);
}
