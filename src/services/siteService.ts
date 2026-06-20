import { apiGet, apiPut } from '../lib/apiClient';

export interface FooterLink {
  name: string;
  href: string;
}

export interface FooterData {
  categories: FooterLink[];
  sources: FooterLink[];
}

export async function getFooterLinks(): Promise<FooterData> {
  return apiGet('/site/footer');
}

export async function getFooterSettings(): Promise<{ category_ids: number[]; source_ids: number[] }> {
  return apiGet('/admin/site-settings/footer', true);
}

export async function updateFooterSettings(data: {
  category_ids: number[];
  source_ids: number[];
}): Promise<void> {
  await apiPut('/admin/site-settings/footer', data, true);
}

export type SocialPlatform = 'x' | 'instagram' | 'facebook' | 'youtube' | 'telegram' | 'whatsapp';

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface SocialLinkSetting extends SocialLink {
  enabled: boolean;
}

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatform, string> = {
  x: 'X (Twitter)',
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  telegram: 'Telegram',
  whatsapp: 'WhatsApp',
};

export async function getSocialLinks(): Promise<SocialLink[]> {
  const data = await apiGet<{ links: SocialLink[] }>('/site/social-links');
  return data.links;
}

export async function getSocialLinkSettings(): Promise<SocialLinkSetting[]> {
  const data = await apiGet<{ links: SocialLinkSetting[] }>('/admin/site-settings/social-links', true);
  return data.links;
}

export async function updateSocialLinkSettings(links: SocialLinkSetting[]): Promise<void> {
  await apiPut('/admin/site-settings/social-links', { links }, true);
}

export type EmailNotificationEventKey =
  | 'user_registered'
  | 'contact_form'
  | 'new_comment'
  | 'account_deleted';

export interface EmailNotificationSettings {
  recipient: {
    to: string[];
    cc: string[];
    bcc: string[];
  };
  events: Record<EmailNotificationEventKey, { enabled: boolean }>;
  event_labels: Record<EmailNotificationEventKey, string>;
}

export async function getEmailNotificationSettings(): Promise<EmailNotificationSettings> {
  return apiGet('/admin/site-settings/email-notifications', true);
}

export async function updateEmailNotificationSettings(data: {
  recipient: { to: string[]; cc: string[]; bcc: string[] };
  events: Record<string, { enabled: boolean }>;
}): Promise<void> {
  await apiPut('/admin/site-settings/email-notifications', data, true);
}
