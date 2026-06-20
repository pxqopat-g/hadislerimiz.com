import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { getHadithComments, postHadithComment } from '../../services/commentService';
import { useAuth } from '../../hooks/useAuth';
import type { HadithComment } from '../../types/api';
import { ApiClientError } from '../../types/api';

const PRESET_COLORS: Record<string, string> = {
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
  rose: 'bg-rose-500',
  orange: 'bg-orange-500',
  teal: 'bg-teal-500',
  indigo: 'bg-indigo-500',
};

function CommentAvatar({ comment }: { comment: HadithComment }) {
  if (comment.avatar_type === 'upload' && comment.avatar_value) {
    return (
      <img src={comment.avatar_value} alt={`${comment.author_name} avatarı`} loading="lazy" decoding="async" className="w-8 h-8 rounded-full object-cover" />
    );
  }
  const bg = PRESET_COLORS[comment.avatar_value || 'amber'] || PRESET_COLORS.amber;
  const initial = comment.author_name.charAt(0).toUpperCase();
  return (
    <div className={`w-8 h-8 rounded-full ${bg} text-white text-xs font-semibold flex items-center justify-center`}>
      {initial}
    </div>
  );
}

interface HadithCommentsProps {
  hadithId: number;
}

export function HadithComments({ hadithId }: HadithCommentsProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<HadithComment[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    getHadithComments(hadithId)
      .then(setComments)
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  }, [hadithId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await postHadithComment(hadithId, content.trim());
      setSuccess(res.message);
      setContent('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Yorum gönderilemedi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="hadis-yorumlar" className="mt-10 border-t border-amber-100 pt-8 scroll-mt-24">
      <h3 className="text-xl font-islamic font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-amber-600" />
        Yorumlar ({comments.length})
      </h3>

      {loading ? (
        <p className="text-gray-500 text-sm">Yorumlar yükleniyor...</p>
      ) : comments.length === 0 ? (
        <p className="text-gray-500 text-sm mb-4">Henüz onaylanmış yorum yok.</p>
      ) : (
        <ul className="space-y-4 mb-6">
          {comments.map((comment) => (
            <li key={comment.id} className="flex gap-3 bg-amber-50/50 rounded-lg p-4">
              <CommentAvatar comment={comment} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-medium text-gray-900 text-sm">{comment.author_name}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(comment.created_at).toLocaleDateString('tr-TR')}
                  </span>
                </div>
                <p className="text-gray-700 text-sm whitespace-pre-wrap">{comment.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {user ? (
        <div className="bg-white border border-amber-100 rounded-xl p-4">
          {!user.email_verified_at ? (
            <p className="text-amber-700 text-sm">
              Yorum yazmak için{' '}
              <Link to="/giris" className="underline font-medium">
                e-posta adresinizi doğrulayın
              </Link>
              .
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              {error && <p className="text-red-600 text-sm">{error}</p>}
              {success && <p className="text-green-700 text-sm">{success}</p>}
              <textarea
                id="hadith-comment"
                name="comment"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Yorumunuzu yazın..."
                rows={3}
                maxLength={2000}
                autoComplete="off"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-amber-400/50"
              />
              <button
                type="submit"
                disabled={submitting || !content.trim()}
                className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
              >
                {submitting ? 'Gönderiliyor...' : 'Yorum Gönder'}
              </button>
              <p className="text-xs text-gray-400">Yorumlar admin onayından sonra yayınlanır.</p>
            </form>
          )}
        </div>
      ) : (
        <p className="text-gray-600 text-sm">
          Yorum yazmak için{' '}
          <Link to="/giris" className="text-amber-600 hover:underline font-medium">
            giriş yapın
          </Link>
          .
        </p>
      )}
    </section>
  );
}
