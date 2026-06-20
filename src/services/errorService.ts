import { apiPost } from '../lib/apiClient';

export async function logError(error: {
  error_message: string;
  error_stack?: string;
  url?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await apiPost('/logs', {
      ...error,
      user_agent: navigator.userAgent,
    });
  } catch (e) {
    console.error('Failed to log error:', e);
  }
}
