import { ApiClientError } from '../types/api';

const TOKEN_KEY = 'hadislerimiz_token';

export function getBaseUrl(): string {
  const url = import.meta.env.VITE_API_URL;
  if (!url) {
    throw new Error('VITE_API_URL ortam değişkeni tanımlı değil');
  }
  return url.replace(/\/$/, '');
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = false, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    const err = data as { error?: string; details?: unknown };
    throw new ApiClientError(
      err?.error || `HTTP ${response.status}`,
      response.status,
      err?.details
    );
  }

  return data as T;
}

export function apiGet<T>(path: string, auth = false): Promise<T> {
  return apiRequest<T>(path, { method: 'GET', auth });
}

export function apiPost<T>(path: string, body?: unknown, auth = false): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body, auth });
}

export function apiPut<T>(path: string, body?: unknown, auth = true): Promise<T> {
  return apiRequest<T>(path, { method: 'PUT', body, auth });
}

export function apiDelete<T>(path: string, auth = true, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: 'DELETE', auth, body });
}

export function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
