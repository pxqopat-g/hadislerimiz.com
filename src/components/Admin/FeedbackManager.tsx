import React, { useEffect, useState } from 'react';
import { getFeedbackMessages, updateFeedbackMessage } from '../../services/adminService';
import type { FeedbackMessage } from '../../types/api';

export function FeedbackManager() {
  const [messages, setMessages] = useState<FeedbackMessage[]>([]);
  const [status, setStatus] = useState('');

  const load = async () => {
    const data = (await getFeedbackMessages(status || undefined)) as FeedbackMessage[];
    setMessages(data);
  };

  useEffect(() => {
    load();
  }, [status]);

  return (
    <div className="space-y-4">
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="border rounded px-3 py-2">
        <option value="">Tümü</option>
        <option value="pending">Bekleyen</option>
        <option value="responded">Yanıtlanan</option>
        <option value="archived">Arşiv</option>
      </select>

      <div className="space-y-4">
        {messages.map((m) => (
          <div key={m.id} className="bg-white rounded-xl shadow p-6">
            <div className="flex justify-between mb-2">
              <strong>{m.subject}</strong>
              <span className="text-xs text-gray-500">{m.status}</span>
            </div>
            <p className="text-sm text-gray-600 mb-2">{m.name} &lt;{m.email}&gt;</p>
            <p className="text-gray-800 mb-4">{m.message}</p>
            <textarea
              defaultValue={m.response || ''}
              placeholder="Yanıt yazın..."
              className="w-full border rounded p-2 text-sm mb-2"
              rows={3}
              id={`response-${m.id}`}
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const el = document.getElementById(`response-${m.id}`) as HTMLTextAreaElement;
                  updateFeedbackMessage(m.id, { status: 'responded', response: el.value }).then(load);
                }}
                className="bg-amber-600 text-white px-3 py-1 rounded text-sm"
              >
                Yanıtla
              </button>
              <button
                onClick={() => updateFeedbackMessage(m.id, { status: 'archived' }).then(load)}
                className="bg-gray-200 px-3 py-1 rounded text-sm"
              >
                Arşivle
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
