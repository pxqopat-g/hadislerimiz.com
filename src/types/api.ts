export interface ApiUser {
  id: number;
  email: string;
  role: 'user' | 'admin' | 'super_admin';
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  bio: string | null;
  avatar_type: 'preset' | 'upload';
  avatar_value: string | null;
  pending_email: string | null;
  email_verified_at: string | null;
  created_at: string;
  prayer_country_id: number | null;
  prayer_state_id: number | null;
  prayer_city_id: number | null;
  prayer_country_name: string | null;
  prayer_state_name: string | null;
  prayer_city_name: string | null;
  email_notify_reengagement?: boolean;
  email_notify_weekly_stats?: boolean;
  hadith_resume_prompt_enabled?: boolean;
  quran_auto_resume_enabled?: boolean;
  last_active_at?: string | null;
}

export interface HadithComment {
  id: number;
  content: string;
  created_at: string;
  author_name: string;
  avatar_type: 'preset' | 'upload';
  avatar_value: string | null;
}

export interface AdminHadithComment {
  id: number;
  hadith_id: number;
  user_id: number;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  display_name: string | null;
  first_name: string | null;
  email: string;
  hadith_content: string;
}

export interface HadithWithNarrator {
  id: number;
  content: string;
  narrator: string;
  source: string;
  source_raw?: string;
  explanation?: string | null;
  created_at: string;
  updated_at?: string | null;
  category_id: number | null;
  category_name?: string | null;
  category_slug?: string | null;
  slug?: string | null;
  narrator_id: number | null;
  narrator_honorific: string | null;
  narrator_slug?: string | null;
  citations?: import('./citation').HadithCitation[];
  /** Liste önizlemesinde metin sunucuda kısaltıldıysa true */
  is_truncated?: boolean;
}

export interface Hadith {
  id: number;
  content: string;
  narrator: string;
  source: string;
  explanation?: string | null;
  created_at: string;
  category_id: number | null;
  narrator_id: number | null;
  slug?: string | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  parent_id: number | null;
  hadith_count: number;
  created_at: string;
}

export interface CategoryGroup extends Category {
  children: Category[];
}

export interface Surah {
  id: number;
  name: string;
  arabic_name: string;
  verse_count: number;
  slug?: string;
}

export interface Verse {
  id: number;
  surah_id: number;
  number: number;
  arabic: string;
  turkish?: string;
  translation?: string;
}

export interface ReligiousDate {
  id: number;
  hijri_date: string;
  hijri_start?: string;
  hijri_end?: string;
  gregorian_date: string;
  start_date?: string;
  end_date?: string;
  name: string;
  year: number;
  type: string;
  celebration_message?: string | null;
}

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  content?: string;
  cover_image: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author_name?: string | null;
  category_id?: number | null;
  category_name?: string | null;
  category_slug?: string | null;
  view_count?: number;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
}

export interface AdminBlogPost extends BlogPost {
  content: string;
  status: 'draft' | 'published';
  author_id: number | null;
}

export interface FeedbackMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
  status: 'pending' | 'responded' | 'archived';
  responded_at: string | null;
  response: string | null;
}

export interface SystemLog {
  id: number;
  error_message: string;
  error_stack: string | null;
  url: string | null;
  user_agent: string | null;
  created_at: string;
  metadata: Record<string, unknown> | null;
  status: 'unresolved' | 'resolved';
  resolved_at: string | null;
  resolution_notes: string | null;
}

export interface ReadingHistoryItem {
  hadith: HadithWithNarrator;
  viewed_at: string;
}

export interface ApiError {
  error: string;
  details?: unknown;
}

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}
