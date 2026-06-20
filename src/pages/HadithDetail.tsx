import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Quote } from 'lucide-react';
import { HadithActionBar } from '../components/Hadith/HadithActionBar';
import {
  getHadithById,
  type HadithNavigation,
} from '../services/hadith/categoryHadiths';
import { useAuth } from '../hooks/useAuth';
import { useSEO } from '../hooks/useSEO';
import type { HadithWithNarrator } from '../types/api';
import { formatNarrator } from '../utils/narratorUtils';
import { type HadithTagSlugs } from '../services/hadith/hadithTagLinks';
import {
  addToHistory,
  getHadithStatusBatch,
  addFavorite,
  removeFavorite,
  removeFromHistory,
} from '../services/userService';
import {
  dismissHadithResumeForSession,
  loadHadithResume,
  saveHadithResume,
} from '../services/readingResumeService';
import { HadithComments } from '../components/Hadith/HadithComments';
import { HadithCitationList } from '../components/Hadith/HadithCitationList';
import { NarratorIcon, SourceIcon } from '../components/Hadith/MetaIcons';
import { HadithDetailNav } from '../components/Hadith/HadithDetailNav';
import { PageShell } from '../components/PageShell/PageShell';
import { ExportMenu } from '../components/ExportMenu';
import type { HadithExportFormat } from '../components/ExportMenu';
import { exportToCSV, exportToJSON, exportToTXT } from '../utils/exportUtils';
import { exportHadithsToPDF, hadithToPdfItem } from '../utils/hadithPdfExport';
import { hadithPath } from '../utils/hadithUrl';
import { categoryPath } from '../services/categoryService';

export function HadithDetail() {
  const { id, slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [hadith, setHadith] = useState<HadithWithNarrator | null>(null);
  const [slugs, setSlugs] = useState<HadithTagSlugs>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorite, setFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [read, setRead] = useState(false);
  const [navigation, setNavigation] = useState<HadithNavigation | null>(null);
  const [related, setRelated] = useState<HadithWithNarrator[]>([]);

  const hadithId = id ? parseInt(id, 10) : 0;

  const handleBackToList = () => {
    const saved = loadHadithResume();
    if (saved) dismissHadithResumeForSession(saved.updatedAt);
    navigate('/hadisler', { state: { skipHadithResumePrompt: true } });
  };

  const narratorLabel = hadith ? formatNarrator(hadith.narrator, hadith.narrator_honorific) : null;
  const canonicalPath = hadith
    ? (hadith.slug ? `/hadisler/${hadith.id}/${hadith.slug}` : `/hadisler/${hadith.id}`)
    : (id ? `/hadisler/${id}` : undefined);

  useSEO({
    title: hadith ? `${narratorLabel ?? hadith.narrator} - Hadis` : 'Hadis Detayı',
    description: hadith
      ? hadith.content.slice(0, 160)
      : 'Hadis-i şerif detay sayfası.',
    canonical: canonicalPath,
    ogType: 'article',
    jsonLd: hadith ? [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `${narratorLabel ?? hadith.narrator} - Hadis`,
        description: hadith.content.slice(0, 160),
        ...(hadith.explanation ? { articleBody: hadith.explanation } : {}),
        image: 'https://www.hadislerimiz.com/pictures/og-default.png',
        author: { '@type': 'Person', name: narratorLabel ?? hadith.narrator },
        publisher: {
          '@type': 'Organization',
          name: 'Hadislerimiz.com',
          logo: { '@type': 'ImageObject', url: 'https://www.hadislerimiz.com/pictures/og-default.png' },
        },
        url: `https://www.hadislerimiz.com${canonicalPath ?? ''}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: 'https://www.hadislerimiz.com/' },
          { '@type': 'ListItem', position: 2, name: 'Hadisler', item: 'https://www.hadislerimiz.com/hadisler' },
          ...(hadith.category_name && hadith.category_slug
            ? [{
                '@type': 'ListItem',
                position: 3,
                name: hadith.category_name,
                item: `https://www.hadislerimiz.com/hadisler/kategori/${hadith.category_slug}`,
              }]
            : []),
          {
            '@type': 'ListItem',
            position: hadith.category_name && hadith.category_slug ? 4 : 3,
            name: narratorLabel ?? hadith.narrator,
            item: `https://www.hadislerimiz.com${canonicalPath ?? ''}`,
          },
        ],
      },
      ...(related.length > 0
        ? [{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'İlgili Hadisler',
            itemListElement: related.map((r, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `https://www.hadislerimiz.com${hadithPath(r)}`,
              name: r.content.slice(0, 100),
            })),
          }]
        : []),
    ] : undefined,
  });

  useEffect(() => {
    if (!hadith || !hadith.slug) return;
    if (slug !== hadith.slug) {
      navigate(`/hadisler/${hadith.id}/${hadith.slug}`, { replace: true });
    }
  }, [hadith, slug, navigate]);

  useEffect(() => {
    const loadHadith = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const [result, status] = await Promise.all([
          getHadithById(hadithId, { include: ['navigation', 'tags', 'related'] }),
          user ? getHadithStatusBatch([hadithId]) : Promise.resolve(null),
        ]);

        if (result) {
          setHadith(result.hadith);
          setSlugs(result.tag_slugs ?? {});
          setNavigation(result.navigation ?? null);
          setRelated(result.related ?? []);

          if (user && status) {
            setRead(status.history.includes(hadithId));
            setFavorite(status.favorites.includes(hadithId));
            addToHistory(hadithId)
              .then(() => setRead(true))
              .catch(() => {});
          }
        } else {
          setError('Hadis bulunamadı.');
        }
      } catch (err) {
        console.error('Error loading hadith:', err);
        setError('Hadis yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };

    loadHadith();
  }, [id, hadithId, user]);

  useEffect(() => {
    if (loading || !hadith) return;

    const label = `${formatNarrator(hadith.narrator, hadith.narrator_honorific)} — ${hadith.content.slice(0, 120)}${hadith.content.length > 120 ? '…' : ''}`;
    saveHadithResume({
      kind: 'detail',
      path: `/hadisler/${hadithId}`,
      hadithId,
      hadithLabel: label,
      scrollY: 0,
    });
  }, [loading, hadith, hadithId]);

  const toggleRead = async () => {
    if (!user || !hadith) return;
    setReadLoading(true);
    try {
      if (read) {
        await removeFromHistory(hadith.id);
        setRead(false);
      } else {
        await addToHistory(hadith.id);
        setRead(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setReadLoading(false);
    }
  };

  const toggleFavorite = async () => {
    if (!user || !hadith) return;
    setFavLoading(true);
    try {
      if (favorite) {
        await removeFavorite(hadith.id);
        setFavorite(false);
      } else {
        await addFavorite(hadith.id);
        setFavorite(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFavLoading(false);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-600 border-t-transparent"></div>
        </div>
      </PageShell>
    );
  }

  if (error || !hadith) {
    return (
      <PageShell>
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">
          {error || 'Hadis bulunamadı.'}
        </div>
        <button
          type="button"
          onClick={handleBackToList}
          className="inline-flex items-center gap-2 mt-4 text-amber-600 hover:text-amber-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Hadislere Dön
        </button>
      </PageShell>
    );
  }

  const handleExport = async (format: HadithExportFormat) => {
    const filename = `hadis_${hadith.id}`;
    const item = hadithToPdfItem(hadith);

    switch (format) {
      case 'csv':
        exportToCSV([item], filename);
        break;
      case 'json':
        exportToJSON([item], filename);
        break;
      case 'txt':
        exportToTXT([item], filename);
        break;
      case 'pdf':
        await exportHadithsToPDF([item], filename, {
          title: 'Hadis-i Şerif',
          subtitle: `Hadis #${hadith.id}`,
        });
        break;
    }
  };

  return (
    <PageShell>
        <button
          type="button"
          onClick={handleBackToList}
          className="inline-flex items-center gap-2 text-amber-600 hover:text-amber-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Hadislere Dön
        </button>

        <HadithDetailNav navigation={navigation} currentId={hadith.id} />

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <HadithActionBar
            hadithId={hadith.id}
            excerpt={hadith.content}
            isFavorite={favorite}
            isRead={read}
            isLoggedIn={!!user}
            favLoading={favLoading}
            onToggleFavorite={toggleFavorite}
            onToggleRead={toggleRead}
            readLoading={readLoading}
          />
          <ExportMenu onExport={handleExport} className="self-start sm:self-auto" />
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex items-start gap-4">
            <Quote className="flex-shrink-0 w-8 h-8 text-amber-500 mt-1" />
            <div>
              {hadith.category_name && (hadith.category_slug || hadith.category_id != null) && (
                <Link
                  to={hadith.category_slug ? categoryPath(hadith.category_slug) : categoryPath(String(hadith.category_id))}
                  className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold hover:bg-amber-200 transition-colors mb-4"
                >
                  {hadith.category_name}
                </Link>
              )}
              <p className="text-2xl text-gray-800 font-islamic leading-relaxed mb-6">
                {hadith.content}
              </p>
              <div className="theme-hadith-divider border-t pt-6">
                {slugs.narratorSlug ? (
                  <Link
                    to={`/nakledenler/${slugs.narratorSlug}`}
                    className="inline-flex items-center gap-2 text-xl text-amber-700 font-medium mb-2 hover:text-amber-800 hover:underline transition-colors"
                  >
                    <NarratorIcon className="w-5 h-5" />
                    {formatNarrator(hadith.narrator, hadith.narrator_honorific)}
                  </Link>
                ) : (
                  <p className="inline-flex items-center gap-2 text-xl text-amber-700 font-medium mb-2">
                    <NarratorIcon className="w-5 h-5" />
                    {formatNarrator(hadith.narrator, hadith.narrator_honorific)}
                  </p>
                )}
                <div className="mt-4">
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">
                    <SourceIcon />
                    Kaynak
                  </p>
                  {(hadith.citations?.length ?? 0) > 0 ? (
                    <HadithCitationList
                      citations={hadith.citations!}
                      sourceRaw={hadith.source_raw ?? hadith.source}
                      hadithId={hadith.id}
                    />
                  ) : (
                    <p className="text-gray-600">{hadith.source}</p>
                  )}
                </div>
              </div>

              {hadith.explanation && (
                <div className="theme-hadith-divider border-t pt-6 mt-6">
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                    Açıklama
                  </p>
                  <div className="text-gray-700 leading-relaxed space-y-3">
                    {hadith.explanation.split(/\n{2,}/).map((para, i) => (
                      <p key={i}>{para.trim()}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-8" aria-label="İlgili hadisler">
            <h2 className="text-lg font-islamic font-semibold text-gray-900 mb-4">
              İlgili Hadisler
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to={hadithPath(r)}
                  className="block bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-4 border border-transparent hover:border-amber-200"
                >
                  <p className="text-gray-800 font-islamic leading-relaxed line-clamp-3">
                    {r.content}
                  </p>
                  <p className="mt-2 text-sm text-amber-700">
                    {formatNarrator(r.narrator, r.narrator_honorific)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <HadithComments hadithId={hadith.id} />
    </PageShell>
  );
}
