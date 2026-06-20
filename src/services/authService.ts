import { apiDelete, apiGet, apiPost, apiPut, setToken, getToken, getBaseUrl } from '../lib/apiClient';
import type { ApiUser } from '../types/api';
import { syncReadingPreferencesFromUser } from './readingResumeService';

interface LoginResponse {
  token: string;
  user: ApiUser;
}

interface MeResponse {
  user: ApiUser;
}

export async function signIn(email: string, password: string): Promise<LoginResponse> {
  const data = await apiPost<LoginResponse>('/auth/login', { email, password });
  setToken(data.token);
  syncReadingPreferencesFromUser(data.user);
  return data;
}

export async function signUp(
  email: string,
  password: string,
  displayName?: string
): Promise<{ message: string }> {
  return apiPost('/auth/register', {
    email,
    password,
    display_name: displayName,
  });
}

export async function signOut(): Promise<void> {
  try {
    await apiPost('/auth/logout', undefined, true);
  } catch {
    // ignore
  }
  setToken(null);
}

export async function getCurrentUser(): Promise<ApiUser | null> {
  if (!localStorage.getItem('hadislerimiz_token')) {
    return null;
  }
  try {
    const data = await apiGet<MeResponse>('/auth/me', true);
    return data.user;
  } catch {
    setToken(null);
    return null;
  }
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  return apiPost('/auth/verify-email', { token });
}

export async function confirmEmailChange(token: string): Promise<{ message: string }> {
  return apiPost('/auth/confirm-email-change', { token });
}

export async function resendVerification(): Promise<{ message: string }> {
  return apiPost('/auth/resend-verification', undefined, true);
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  return apiPost('/auth/forgot-password', { email });
}

export async function resetPassword(
  token: string,
  password: string
): Promise<{ message: string }> {
  return apiPost('/auth/reset-password', { token, password });
}

export async function updateProfile(data: {
  display_name?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  bio?: string;
}): Promise<ApiUser> {
  const res = await apiPut<MeResponse>('/auth/me', data);
  return res.user;
}

export async function requestEmailChange(email: string): Promise<{ message: string }> {
  return apiPost('/auth/request-email-change', { email }, true);
}

export async function updateAvatarPreset(preset: string): Promise<ApiUser> {
  const res = await apiPost<MeResponse>('/auth/avatar/preset', { preset }, true);
  return res.user;
}

export async function uploadAvatar(file: File): Promise<ApiUser> {
  const formData = new FormData();
  formData.append('avatar', file);

  const token = getToken();
  const response = await fetch(`${getBaseUrl()}/auth/avatar/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.error || `HTTP ${response.status}`);
  }

  return data.user as ApiUser;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  return apiPost('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  }, true);
}

export function isAdminUser(user: ApiUser | null): boolean {
  return user?.role === 'admin' || user?.role === 'super_admin';
}

export async function updateNotificationPreferences(prefs: {
  email_notify_reengagement?: boolean;
  email_notify_weekly_stats?: boolean;
}): Promise<ApiUser> {
  const res = await apiPut<MeResponse>('/auth/notification-preferences', prefs, true);
  return res.user;
}

export async function deleteAccount(password: string): Promise<{ message: string }> {
  return apiDelete<{ message: string }>('/auth/account', true, { password });
}
