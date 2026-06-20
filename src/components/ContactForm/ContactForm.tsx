import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { ContactFormData } from './types';
import { ContactInput } from './ContactInput';
import { ContactTextArea } from './ContactTextArea';
import { submitContactMessage } from '../../services/contactService';
import { logError } from '../../services/errorService';
import { ApiClientError } from '../../types/api';

export function ContactForm() {
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await submitContactMessage(formData);
      setSuccess(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      const errorMessage = err instanceof ApiClientError
        ? err.message
        : 'Mesajınız gönderilirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.';
      setError(errorMessage);
      
      // Log the error
      await logError({
        error_message: err instanceof Error ? err.message : 'Unknown error in contact form submission',
        error_stack: err instanceof Error ? err.stack : undefined,
        url: window.location.href,
        user_agent: navigator.userAgent,
        metadata: {
          formData: {
            ...formData,
            email: '***@***.***' // Mask email for privacy
          }
        }
      });
      
      console.error('Error submitting form:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-green-600 p-4 rounded-lg text-sm">
          Mesajınız başarıyla gönderildi. En kısa sürede size dönüş yapacağız.
        </div>
      )}

      <ContactInput
        label="İsim Soyisim"
        name="name"
        value={formData.name}
        onChange={handleChange}
        required
      />
      
      <ContactInput
        label="E-posta"
        name="email"
        type="email"
        value={formData.email}
        onChange={handleChange}
        required
      />
      
      <ContactInput
        label="Konu"
        name="subject"
        value={formData.subject}
        onChange={handleChange}
        required
      />
      
      <ContactTextArea
        label="Mesajınız"
        name="message"
        value={formData.message}
        onChange={handleChange}
        required
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-amber-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
      >
        <Send className="w-5 h-5" />
        {loading ? 'Gönderiliyor...' : 'Gönder'}
      </button>
    </form>
  );
}