import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { getAdminComments, updateAdminComment } from '../../services/adminService';
import type { AdminHadithComment } from '../../types/api';

export function CommentManager() {
  const [comments, setComments] = useState<AdminHadithComment[]>([]);
  const [status, setStatus] = useState('pending');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getAdminComments(status);
      setComments(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  const handleUpdate = async (id: number, newStatus: 'approved' | 'rejected') => {
    await updateAdminComment(id, newStatus);
    await load();
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {(['pending', 'approved', 'rejected', 'all'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-sm ${
              status === s ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {s === 'pending' ? 'Bekleyen' : s === 'approved' ? 'Onaylı' : s === 'rejected' ? 'Reddedilen' : 'Tümü'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-slate-400">Yükleniyor...</p>
      ) : comments.length === 0 ? (
        <p className="text-slate-400">Yorum bulunamadı.</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="bg-white rounded-xl p-4 text-gray-900">
              <div className="flex justify-between items-start gap-4 mb-2">
                <div>
                  <p className="font-medium text-sm">
                    {comment.display_name || comment.first_name || comment.email}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(comment.created_at).toLocaleString('tr-TR')} — Hadis #{comment.hadith_id}
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${
                  comment.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                  comment.status === 'approved' ? 'bg-green-100 text-green-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {comment.status}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-2 line-clamp-2 italic">
                &ldquo;{comment.hadith_content.slice(0, 120)}...&rdquo;
              </p>
              <p className="text-sm text-gray-800 mb-3">{comment.content}</p>
              {comment.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdate(comment.id, 'approved')}
                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm"
                  >
                    <Check className="w-4 h-4" /> Onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdate(comment.id, 'rejected')}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm"
                  >
                    <X className="w-4 h-4" /> Reddet
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
