import { apiGet, apiPost } from '../lib/apiClient';
import type { HadithComment } from '../types/api';

export async function getHadithComments(hadithId: number): Promise<HadithComment[]> {
  const data = await apiGet<{ comments: HadithComment[] }>(`/hadiths/${hadithId}/comments`);
  return data.comments;
}

export async function postHadithComment(hadithId: number, content: string): Promise<{ message: string }> {
  return apiPost(`/hadiths/${hadithId}/comments`, { content }, true);
}
