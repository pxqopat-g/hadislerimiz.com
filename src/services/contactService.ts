import { apiPost } from '../lib/apiClient';

export async function submitContactMessage(message: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  await apiPost('/contact', message);
}
