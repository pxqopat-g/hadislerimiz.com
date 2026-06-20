import React, { useEffect, useState } from 'react';
import { Bell, Save } from 'lucide-react';
import {
  getEmailNotificationSettings,
  updateEmailNotificationSettings,
  type EmailNotificationSettings,
} from '../../services/siteService';

function emailsToInput(emails: string[]): string {
  return emails.join(', ');
}

function inputToEmails(value: string): string[] {
  return value
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);
}

export function EmailNotificationSettingsManager() {
  const [settings, setSettings] = useState<EmailNotificationSettings | null>(null);
  const [toInput, setToInput] = useState('');
  const [ccInput, setCcInput] = useState('');
  const [bccInput, setBccInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getEmailNotificationSettings()
      .then((data) => {
        setSettings(data);
        setToInput(emailsToInput(data.recipient.to));
        setCcInput(emailsToInput(data.recipient.cc));
        setBccInput(emailsToInput(data.recipient.bcc));
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleEvent = (eventKey: string) => {
    if (!settings) return;
    setSettings({
      ...settings,
      events: {
        ...settings.events,
        [eventKey]: { enabled: !settings.events[eventKey]?.enabled },
      },
    });
  };

  const handleSave = async () => {
    if (!settings) return;

    setSaving(true);
    setMessage(null);
    try {
      await updateEmailNotificationSettings({
        recipient: {
          to: inputToEmails(toInput),
          cc: inputToEmails(ccInput),
          bcc: inputToEmails(bccInput),
        },
        events: settings.events,
      });
      setMessage('Kaydedildi.');
    } catch {
      setMessage('Kayıt başarısız. To alanında en az bir geçerli e-posta olmalı.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-gray-500">Yükleniyor...</p>;
  if (!settings) return <p className="text-gray-500">Ayarlar yüklenemedi.</p>;

  const eventEntries = Object.entries(settings.event_labels);

  return (
    <section className="bg-white border border-amber-100 rounded-xl shadow-sm p-6">
      <div className="flex items-center gap-2 mb-1">
        <Bell className="w-5 h-5 text-amber-600" />
        <h2 className="text-lg font-semibold text-gray-900">E-posta Bildirimleri</h2>
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Site olaylarında yöneticilere gidecek e-postaları buradan yönetebilirsiniz.
        SMTP ayarları sunucu yapılandırmasından (.env) okunur.
      </p>

      <div className="space-y-4 mb-8">
        <div>
          <label htmlFor="email-to" className="block text-sm font-medium text-gray-700 mb-1">
            To (birincil alıcılar)
          </label>
          <input
            id="email-to"
            type="text"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
            placeholder="selam@hadislerimiz.com, diger@ornek.com"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-amber-500 focus:border-amber-500"
          />
        </div>
        <div>
          <label htmlFor="email-cc" className="block text-sm font-medium text-gray-700 mb-1">
            CC (bilgi kopyası)
          </label>
          <input
            id="email-cc"
            type="text"
            value={ccInput}
            onChange={(e) => setCcInput(e.target.value)}
            placeholder="Virgülle ayırın"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-amber-500 focus:border-amber-500"
          />
        </div>
        <div>
          <label htmlFor="email-bcc" className="block text-sm font-medium text-gray-700 mb-1">
            BCC (gizli kopya)
          </label>
          <input
            id="email-bcc"
            type="text"
            value={bccInput}
            onChange={(e) => setBccInput(e.target.value)}
            placeholder="Virgülle ayırın"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:ring-amber-500 focus:border-amber-500"
          />
        </div>
      </div>

      <h3 className="text-sm font-semibold text-gray-800 mb-3">Bildirim türleri</h3>
      <ul className="space-y-2 mb-6">
        {eventEntries.map(([key, label]) => (
          <li key={key}>
            <label className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer py-2 px-3 rounded-lg hover:bg-amber-50">
              <input
                type="checkbox"
                checked={settings.events[key]?.enabled ?? false}
                onChange={() => toggleEvent(key)}
                className="theme-checkbox"
              />
              <span>{label}</span>
            </label>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-500 disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        {saving ? 'Kaydediliyor...' : 'Kaydet'}
      </button>
      {message && <p className="text-sm text-amber-700 mt-3">{message}</p>}
    </section>
  );
}
