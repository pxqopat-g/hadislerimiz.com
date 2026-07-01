import { apiGet, apiPost, apiPut, apiDelete, buildQuery, getBaseUrl, getToken } from '../lib/apiClient';
import type { AdminHadithComment, Hadith, HadithWithNarrator, ReligiousDate } from '../types/api';

export async function isAdmin(): Promise<boolean> {
  try {
    const data = await apiGet<{ user: { role: string } }>('/auth/me', true);
    return data.user.role === 'admin' || data.user.role === 'super_admin';
  } catch {
    return false;
  }
}

export async function getAdminHadiths(
  page = 1,
  pageSize = 50,
  filters?: { id?: number; q?: string }
): Promise<{
  hadiths: Hadith[];
  count: number;
}> {
  return apiGet(
    `/admin/hadiths${buildQuery({
      page,
      pageSize,
      id: filters?.id,
      q: filters?.q,
    })}`,
    true
  );
}

export async function createHadith(
  hadith: Omit<Hadith, 'id' | 'created_at'>
): Promise<{ id: number }> {
  return apiPost('/admin/hadiths', hadith, true);
}

export async function updateHadith(
  id: number,
  hadith: Partial<Omit<Hadith, 'id' | 'created_at'>>
): Promise<void> {
  await apiPut(`/admin/hadiths/${id}`, hadith, true);
}

export async function deleteHadith(id: number): Promise<void> {
  await apiDelete(`/admin/hadiths/${id}`, true);
}

export async function generateHadithExplanation(payload: {
  content: string;
  narrator: string;
  source: string;
}): Promise<{ explanation: string }> {
  return apiPost('/admin/hadiths/generate-explanation', payload, true);
}

export async function getAdminCategories(): Promise<unknown[]> {
  const data = await apiGet<{ categories: unknown[] }>('/categories', true);
  return data.categories;
}

export async function createCategory(category: {
  id: number;
  name: string;
  slug: string;
  parent_id?: number | null;
}): Promise<void> {
  await apiPost('/admin/categories', category, true);
}

export async function updateCategory(
  id: number,
  data: { name?: string; slug?: string; description?: string | null; parent_id?: number | null }
): Promise<void> {
  await apiPut(`/admin/categories/${id}`, data, true);
}

export async function deleteCategory(id: number): Promise<void> {
  await apiDelete(`/admin/categories/${id}`, true);
}

export async function getAdminTags(type?: string): Promise<unknown[]> {
  const data = await apiGet<{ tags: unknown[] }>(
    `/admin/tags${buildQuery({ type })}`,
    true
  );
  return data.tags;
}

export async function createTag(tag: Record<string, unknown>): Promise<{ id: number }> {
  return apiPost('/admin/tags', tag, true);
}

export async function updateTag(id: number, tag: Record<string, unknown>): Promise<void> {
  await apiPut(`/admin/tags/${id}`, tag, true);
}

export async function deleteTag(id: number): Promise<void> {
  await apiDelete(`/admin/tags/${id}`, true);
}

export interface HeroHadithItem {
  id: number;
  content_type: 'hadith' | 'verse';
  hadith_id: number | null;
  verse_id: number | null;
  display_text: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  content_preview: string;
  narrator: string | null;
  source: string | null;
  surah_name?: string | null;
  verse_number?: number | null;
}

export async function getAdminHeroHadiths(): Promise<HeroHadithItem[]> {
  const data = await apiGet<{ items: HeroHadithItem[] }>('/admin/hero-hadiths', true);
  return data.items;
}

export async function createHeroHadith(payload: {
  content_type?: 'hadith' | 'verse';
  hadith_id?: number;
  verse_id?: number;
  surah_id?: number;
  verse_number?: number;
  display_text?: string;
}): Promise<{ id: number }> {
  return apiPost('/admin/hero-hadiths', payload, true);
}

export async function updateHeroHadith(
  id: number,
  data: { sort_order?: number; is_active?: boolean; display_text?: string | null }
): Promise<void> {
  await apiPut(`/admin/hero-hadiths/${id}`, data, true);
}

export async function deleteHeroHadith(id: number): Promise<void> {
  await apiDelete(`/admin/hero-hadiths/${id}`, true);
}

export async function getFeedbackMessages(status?: string): Promise<unknown[]> {
  const data = await apiGet<{ messages: unknown[] }>(
    `/admin/feedback${buildQuery({ status })}`,
    true
  );
  return data.messages;
}

export async function updateFeedbackMessage(
  id: number,
  data: { status?: string; response?: string }
): Promise<void> {
  await apiPut(`/admin/feedback/${id}`, data, true);
}

export async function getSystemLogs(status?: string): Promise<unknown[]> {
  const data = await apiGet<{ logs: unknown[] }>(
    `/admin/logs${buildQuery({ status })}`,
    true
  );
  return data.logs;
}

export async function updateSystemLog(
  id: number,
  data: { status?: string; resolution_notes?: string }
): Promise<void> {
  await apiPut(`/admin/logs/${id}`, data, true);
}

export async function getAdminUsers(): Promise<unknown[]> {
  const data = await apiGet<{ users: unknown[] }>('/admin/users', true);
  return data.users;
}

export async function updateAdminUser(
  id: number,
  data: {
    role?: string;
    is_active?: boolean;
    display_name?: string;
    email?: string;
    email_verified?: boolean;
  }
): Promise<void> {
  await apiPut(`/admin/users/${id}`, data, true);
}

export async function deleteAdminUser(id: number): Promise<void> {
  await apiDelete(`/admin/users/${id}`, true);
}

export async function getAdminComments(status = 'pending'): Promise<AdminHadithComment[]> {
  const data = await apiGet<{ comments: AdminHadithComment[] }>(
    `/admin/comments${buildQuery({ status })}`,
    true
  );
  return data.comments;
}

export async function updateAdminComment(
  id: number,
  status: 'approved' | 'rejected'
): Promise<void> {
  await apiPut(`/admin/comments/${id}`, { status }, true);
}

export interface QuranImportStatus {
  surah_count: number;
  verse_count: number;
  translation_count: number;
  verse_translation_count: number;
  has_translations_schema: boolean;
  staging: Record<string, { exists: boolean; rows: number }>;
  ready: boolean;
  can_import: boolean;
}

export async function getQuranImportStatus(): Promise<QuranImportStatus> {
  return apiGet<QuranImportStatus>('/admin/quran/import-status', true);
}

export async function runQuranImport(): Promise<{
  success: boolean;
  logs: string[];
  summary: Record<string, number>;
  status?: QuranImportStatus;
}> {
  const token = getToken();
  const response = await fetch(`${getBaseUrl()}/admin/quran/import`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: '{}',
  });
  const data = (await response.json()) as {
    success?: boolean;
    logs?: string[];
    summary?: Record<string, number>;
    status?: QuranImportStatus;
    error?: string;
  };

  if (!response.ok) {
    const err = Object.assign(new Error(data.error ?? 'Import başarısız'), {
      logs: data.logs ?? [],
    });
    throw err;
  }

  return {
    success: true,
    logs: data.logs ?? [],
    summary: data.summary ?? {},
    status: data.status,
  };
}

export async function runQuranRestore(): Promise<{
  success: boolean;
  logs: string[];
  summary: Record<string, number>;
  status?: QuranImportStatus;
}> {
  const token = getToken();
  const response = await fetch(`${getBaseUrl()}/admin/quran/restore`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: '{}',
  });
  const data = (await response.json()) as {
    success?: boolean;
    logs?: string[];
    summary?: Record<string, number>;
    status?: QuranImportStatus;
    error?: string;
  };

  if (!response.ok) {
    const err = Object.assign(new Error(data.error ?? 'Geri yükleme başarısız'), {
      logs: data.logs ?? [],
    });
    throw err;
  }

  return {
    success: true,
    logs: data.logs ?? [],
    summary: data.summary ?? {},
    status: data.status,
  };
}

export async function getAdminReligiousDates(year?: number): Promise<ReligiousDate[]> {
  const data = await apiGet<{ dates: ReligiousDate[] }>(
    `/admin/religious-dates${year ? buildQuery({ year }) : ''}`,
    true
  );
  return data.dates;
}

export async function updateReligiousDate(
  id: number,
  data: Partial<
    Pick<
      ReligiousDate,
      'name' | 'type' | 'start_date' | 'end_date' | 'hijri_start' | 'hijri_end' | 'celebration_message' | 'year'
    >
  >
): Promise<void> {
  await apiPut(`/admin/religious-dates/${id}`, data, true);
}

export async function createReligiousDate(
  data: Omit<ReligiousDate, 'id' | 'gregorian_date' | 'hijri_date'>
): Promise<{ id: number }> {
  return apiPost('/admin/religious-dates', data, true);
}

export async function deleteReligiousDate(id: number): Promise<void> {
  await apiDelete(`/admin/religious-dates/${id}`, true);
}

export interface MaintenanceTask {
  id: string;
  name: string;
  description: string;
  script: string;
  danger: 'low' | 'medium' | 'high';
  can_run: boolean;
  blocked_reason: string | null;
  ks_path?: string;
  options?: Record<string, { type: string; label: string; default: boolean }>;
}

export interface MaintenanceStatus {
  environment: {
    export_dir_exists: boolean;
    httpdocs_exists: boolean;
    ks_txt_path: string;
    ks_txt_exists: boolean;
    hadith_export_count: number;
    tag_export_count: number;
    empty_tags_preview?: {
      narrators: number;
      books: number;
      collections: number;
    } | null;
  };
  tasks: MaintenanceTask[];
}

export async function getMaintenanceStatus(): Promise<MaintenanceStatus> {
  return apiGet<MaintenanceStatus>('/admin/maintenance', true);
}

export async function runMaintenanceTask(
  task: string,
  options: Record<string, boolean> = {}
): Promise<{
  success: boolean;
  logs: string[];
  summary: Record<string, unknown>;
  status?: MaintenanceStatus;
}> {
  const token = getToken();
  const response = await fetch(`${getBaseUrl()}/admin/maintenance/run`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ task, options }),
  });
  const data = (await response.json()) as {
    success?: boolean;
    logs?: string[];
    summary?: Record<string, unknown>;
    status?: MaintenanceStatus;
    error?: string;
  };

  if (!response.ok) {
    const err = Object.assign(new Error(data.error ?? 'Bakım işlemi başarısız'), {
      logs: data.logs ?? [],
    });
    throw err;
  }

  return {
    success: true,
    logs: data.logs ?? [],
    summary: data.summary ?? {},
    status: data.status,
  };
}

export interface SchemaMigration {
  filename: string;
  applied: boolean;
  applied_at: string | null;
  applied_by: number | null;
}

export interface MigrationsStatus {
  migrations: SchemaMigration[];
  migrations_dir: string;
}

export async function getMigrationsStatus(): Promise<MigrationsStatus> {
  return apiGet<MigrationsStatus>('/admin/migrations', true);
}

export async function runMigration(filename: string): Promise<{
  success: boolean;
  logs: string[];
  filename: string;
  migrations: SchemaMigration[];
}> {
  const token = getToken();
  const response = await fetch(`${getBaseUrl()}/admin/migrations/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ filename }),
  });

  const data = (await response.json()) as {
    success?: boolean;
    logs?: string[];
    filename?: string;
    migrations?: SchemaMigration[];
    error?: string;
  };

  if (!response.ok) {
    return {
      success: false,
      logs: data.logs ?? [data.error ?? 'Migration başarısız'],
      filename: data.filename ?? filename,
      migrations: data.migrations ?? [],
    };
  }

  return {
    success: data.success ?? true,
    logs: data.logs ?? [],
    filename: data.filename ?? filename,
    migrations: data.migrations ?? [],
  };
}

export type { HadithWithNarrator };
