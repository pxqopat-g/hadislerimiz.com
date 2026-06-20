import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ChevronLeft, Library } from 'lucide-react';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { HadithList } from '../components/Hadiths/HadithList';
import { Pagination } from '../components/Hadiths/Pagination';
import { ExportMenu, ExportMenuRow } from '../components/ExportMenu';
import { useSEO } from '../hooks/useSEO';
import { breadcrumbJsonLd, type Breadcrumb } from '../utils/seoJsonLd';
import {
  getBookBySlug,
  getHadithsByTag,
  getNarratorBySlug,
} from '../services/tagService';
import type { HadithTag, HadithTagType } from '../types/tag';
import type { HadithWithNarrator } from '../types/api';
import { getTagById } from '../services/tagService';
import { exportToCSV, exportToJSON, exportToTXT } from '../utils/exportUtils';
import { exportHadithsToPDF, hadithToPdfItem } from '../utils/hadithPdfExport';
import type { HadithExportFormat } from '../components/ExportMenu';
import { formatNarrator } from '../utils/narratorUtils';

const PAGE_SIZE = 10;

interface TagHadithsProps {
  tagType: HadithTagType;
}

export function TagHadiths({ tagType }: TagHadithsProps) {
  const params = useParams<{ bookSlug?: string; narratorSlug?: string; collectionSlug?: string }>();
  const slug = params.bookSlug ?? params.narratorSlug ?? null;

  const [tag, setTag] = useState<HadithTag | null>(null);
  const [parentCollection, setParentCollection] = useState<HadithTag | null>(null);
  const [hadiths, setHadiths] = useState<HadithWithNarrator[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const isNarrator = tagType === 'narrator';
  const backHref = isNarrator ? '/nakledenler' : '/kaynaklar';
  const backLabel = isNarrator ? 'Nakledenler' : 'Kaynaklar';

  const canonical = tag
    ? isNarrator
      ? `/nakledenler/${tag.slug}`
      : `/kaynaklar/kitap/${tag.slug}`
    : undefined;

  const breadcrumbs: Breadcrumb[] | null = tag
    ? [
        { name: 'Ana Sayfa', path: '/' },
        { name: backLabel, path: backHref },
        { name: tag.name, path: canonical ?? backHref },
      ]
    : null;

  useSEO({
    title: tag
      ? isNarrator
        ? `${tag.name} Hadisleri`
        : `${tag.name} - Hadis Bölümü`
      : 'Hadisler',
    description: tag
      ? isNarrator
        ? `${tag.name} tarafından nakledilen hadis-i şerifler.`
        : `${tag.name} bölümüne ait hadis-i şerifler.`
      : 'Hadis listesi.',
    canonical,
    jsonLd: breadcrumbs ? breadcrumbJsonLd(breadcrumbs) : undefined,
  });

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const t = isNarrator
          ? await getNarratorBySlug(slug)
          : await getBookBySlug(slug);
        if (cancelled) return;
        if (!t) {
          setNotFound(true);
          return;
        }
        setTag(t);
      } catch (err) {
        console.error('Failed to load tag:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, isNarrator]);

  useEffect(() => {
    if (!tag) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const { hadiths: data, count } = await getHadithsByTag(tag.id, currentPage, PAGE_SIZE);
        if (cancelled) return;
        setHadiths(data);
        setTotalPages(Math.max(1, Math.ceil(count / PAGE_SIZE)));
      } catch (err) {
        console.error('Failed to load hadiths for tag:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tag, currentPage]);

  // Load parent collection details when we know parent_id
  useEffect(() => {
    if (isNarrator || !tag?.parent_id) {
      setParentCollection(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const parent = await getTagById(tag.parent_id!);
        if (!cancelled) setParentCollection(parent);
      } catch {
        /* noop */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tag, isNarrator]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExport = async (format: HadithExportFormat) => {
    const base = tag?.name ?? 'hadisler';
    const filename = `${isNarrator ? 'nakleden' : 'kaynak'}_${base}_sayfa_${currentPage}`;
    switch (format) {
      case 'csv':
        exportToCSV(hadiths, filename);
        break;
      case 'json':
        exportToJSON(hadiths, filename);
        break;
      case 'txt':
        exportToTXT(hadiths, filename);
        break;
      case 'pdf':
        await exportHadithsToPDF(hadiths.map(hadithToPdfItem), filename, {
          title: tag?.name ?? 'Hadisler',
          subtitle: `Sayfa ${currentPage}`,
        });
        break;
    }
  };

  if (notFound) return <Navigate to={backHref} replace />;

  return (
    <PageShell>
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-amber-700 mb-6">
          <Link to={backHref} className="hover:text-amber-900 transition-colors inline-flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" />
            {backLabel}
          </Link>
          {parentCollection && (
            <>
              <span className="text-amber-300">/</span>
              <Link
                to={`/kaynaklar/${parentCollection.slug}`}
                className="inline-flex items-center gap-1 hover:text-amber-900 transition-colors"
              >
                <Library className="w-3.5 h-3.5" />
                {parentCollection.name}
              </Link>
            </>
          )}
        </nav>

        <PageHeader
          title={
            tag
              ? isNarrator
                ? formatNarrator(tag.name, tag.description)
                : tag.name
              : '...'
          }
          subtitle={tag ? `${tag.hadith_count} hadis` : undefined}
          align={isNarrator ? 'left' : 'center'}
          className="mb-4"
        />
        {!loading && hadiths.length > 0 && (
          <ExportMenuRow>
            <ExportMenu onExport={handleExport} />
          </ExportMenuRow>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-600 border-t-transparent" />
          </div>
        ) : hadiths.length === 0 ? (
          <div className="bg-white rounded-2xl border border-amber-100 p-10 text-center">
            <p className="text-gray-600">Bu etikete ait hadis bulunamadı.</p>
          </div>
        ) : (
          <>
            <HadithList hadiths={hadiths} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}
    </PageShell>
  );
}
