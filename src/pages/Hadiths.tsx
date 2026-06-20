import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { HadithList } from '../components/Hadiths/HadithList';
import { Pagination } from '../components/Hadiths/Pagination';
import { ExportMenu, ExportMenuRow } from '../components/ExportMenu';
import { ResumeReadingModal } from '../components/ResumeReadingModal';
import { getAllHadiths, getHadithsByCategorySlug } from '../services/hadithService';
import { getCategoryById, categoryPath } from '../services/categoryService';
import { exportToCSV, exportToJSON, exportToTXT } from '../utils/exportUtils';
import { exportHadithsToPDF, hadithToPdfItem } from '../utils/hadithPdfExport';
import type { HadithExportFormat } from '../components/ExportMenu';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { useSEO } from '../hooks/useSEO';
import { breadcrumbJsonLd, type Breadcrumb } from '../utils/seoJsonLd';
import { useHadithResumePrompt } from '../hooks/useHadithResumePrompt';
import { hadithListPath, clearResumeFulfilledIfMatches, dismissHadithResumeForSession, loadHadithResume, saveHadithResume, shouldPromptHadithResume } from '../services/readingResumeService';
import type { HadithWithNarrator } from '../types/api';

const PAGE_SIZE = 10;

function parsePageParam(value: string | null): number {
  const n = parseInt(value ?? '1', 10);
  return Number.isNaN(n) || n < 1 ? 1 : n;
}

export function Hadiths() {
  const { categorySlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [hadiths, setHadiths] = useState<HadithWithNarrator[]>([]);
  const [currentPage, setCurrentPage] = useState(() => parsePageParam(searchParams.get('sayfa')));
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [categoryDescription, setCategoryDescription] = useState<string | null>(null);
  const [resolvedSlug, setResolvedSlug] = useState<string | null>(null);
  const resumeCheckedRef = useRef(false);
  const scrollSaveTimerRef = useRef<number | null>(null);

  const listPath = useMemo(
    () => hadithListPath(categorySlug && !/^\d+$/.test(categorySlug) ? categorySlug : null),
    [categorySlug]
  );

  const resumeContext = useMemo(
    () => ({
      kind: 'list' as const,
      path: listPath,
      page: currentPage,
    }),
    [listPath, currentPage]
  );

  const {
    pendingResume,
    evaluateResumePrompt,
    restoreSilentlyIfMatching,
    handleContinue,
    handleDismiss,
  } = useHadithResumePrompt(resumeContext);

  const breadcrumbs = useMemo<Breadcrumb[]>(() => {
    const crumbs: Breadcrumb[] = [
      { name: 'Ana Sayfa', path: '/' },
      { name: 'Hadisler', path: '/hadisler' },
    ];
    if (categoryName && resolvedSlug) {
      crumbs.push({ name: categoryName, path: categoryPath(resolvedSlug) });
    }
    return crumbs;
  }, [categoryName, resolvedSlug]);

  useSEO({
    title: categoryName ? `${categoryName} Hadisleri` : 'Hadisler',
    description: categoryDescription
      ? categoryDescription.slice(0, 300)
      : categoryName
        ? `${categoryName} konusundaki hadis-i şerifler. Hz. Peygamber'in (s.a.v.) bu konudaki sözleri ve öğütleri.`
        : 'Hz. Peygamber\'in (s.a.v.) tüm hadis-i şeriflerini inceleyin. Konu kategorilerine göre düzenlenmiş binlerce hadis.',
    canonical: resolvedSlug ? categoryPath(resolvedSlug) : '/hadisler',
    jsonLd: breadcrumbJsonLd(breadcrumbs),
  });

  useEffect(() => {
    const page = parsePageParam(searchParams.get('sayfa'));
    if (page !== currentPage) {
      setCurrentPage(page);
    }
  }, [searchParams, currentPage]);

  useEffect(() => {
    if (!categorySlug) {
      setResolvedSlug(null);
      return;
    }

    if (/^\d+$/.test(categorySlug)) {
      getCategoryById(parseInt(categorySlug, 10)).then((cat) => {
        if (cat?.slug) {
          navigate(categoryPath(cat.slug), { replace: true });
        }
      });
    }
  }, [categorySlug, navigate]);

  const persistListPosition = useCallback(() => {
    saveHadithResume({
      kind: 'list',
      path: listPath,
      page: currentPage,
      scrollY: window.scrollY,
      listTitle: categoryName ?? 'Hadisler',
    });
  }, [listPath, currentPage, categoryName]);

  useEffect(() => {
    const loadHadiths = async () => {
      try {
        setLoading(true);
        resumeCheckedRef.current = false;

        if (categorySlug && !/^\d+$/.test(categorySlug)) {
          const { hadiths: data, count, category } = await getHadithsByCategorySlug(
            categorySlug,
            currentPage,
            PAGE_SIZE
          );
          setHadiths(data);
          setTotalPages(Math.ceil(count / PAGE_SIZE));
          setCategoryName(category?.name || null);
          setCategoryDescription(category?.description || null);
          setResolvedSlug(category?.slug || categorySlug);
        } else if (!categorySlug) {
          const { hadiths: data, count } = await getAllHadiths(currentPage, PAGE_SIZE);
          setHadiths(data);
          setTotalPages(Math.ceil(count / PAGE_SIZE));
          setCategoryName(null);
          setCategoryDescription(null);
          setResolvedSlug(null);
        }
      } catch (error) {
        console.error('Failed to load hadiths:', error);
      } finally {
        setLoading(false);
      }
    };

    loadHadiths();
  }, [categorySlug, currentPage]);

  useEffect(() => {
    if (loading || hadiths.length === 0 || resumeCheckedRef.current) return;
    resumeCheckedRef.current = true;

    if (clearResumeFulfilledIfMatches(resumeContext)) {
      restoreSilentlyIfMatching();
      persistListPosition();
      return;
    }

    const skipResumePrompt = (location.state as { skipHadithResumePrompt?: boolean } | null)
      ?.skipHadithResumePrompt;
    if (skipResumePrompt) {
      const saved = loadHadithResume();
      if (saved) dismissHadithResumeForSession(saved.updatedAt);
      navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: {} });
      persistListPosition();
      return;
    }

    if (restoreSilentlyIfMatching()) {
      persistListPosition();
      return;
    }

    const saved = loadHadithResume();
    if (shouldPromptHadithResume(saved, resumeContext)) {
      evaluateResumePrompt();
      return;
    }

    persistListPosition();
  }, [
    loading,
    hadiths,
    resumeContext,
    location.pathname,
    location.search,
    location.state,
    navigate,
    restoreSilentlyIfMatching,
    evaluateResumePrompt,
    persistListPosition,
  ]);

  useEffect(() => {
    const onScroll = () => {
      if (!resumeCheckedRef.current) return;
      if (scrollSaveTimerRef.current) {
        window.clearTimeout(scrollSaveTimerRef.current);
      }
      scrollSaveTimerRef.current = window.setTimeout(() => {
        persistListPosition();
      }, 500);
    };

    const onPageHide = () => {
      if (resumeCheckedRef.current) persistListPosition();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onPageHide);
      if (scrollSaveTimerRef.current) {
        window.clearTimeout(scrollSaveTimerRef.current);
      }
    };
  }, [persistListPosition]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (page > 1) {
      setSearchParams({ sayfa: String(page) });
    } else {
      setSearchParams({});
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    saveHadithResume({
      kind: 'list',
      path: listPath,
      page,
      scrollY: 0,
      listTitle: categoryName ?? 'Hadisler',
    });
  };

  const handleExport = async (format: HadithExportFormat) => {
    const filename = `hadisler${categoryName ? '_' + categoryName : ''}_sayfa_${currentPage}`;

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
        await exportHadithsToPDF(
          hadiths.map(hadithToPdfItem),
          filename,
          {
            title: categoryName ? `${categoryName} Hadisleri` : 'Hadisler',
            subtitle: `Sayfa ${currentPage}`,
          }
        );
        break;
    }
  };

  return (
    <PageShell>
        <PageHeader
          title={categoryName ?? 'Hadisler'}
          subtitle={categoryName ? 'Bu konudaki hadis-i şerifler' : undefined}
          className="mb-4"
        />
        {categoryDescription && (
          <div className="theme-card bg-white rounded-xl shadow-sm p-5 mb-4 text-gray-700 leading-relaxed">
            {categoryDescription.split(/\n{2,}/).map((para, i) => (
              <p key={i} className={i > 0 ? 'mt-3' : undefined}>{para.trim()}</p>
            ))}
          </div>
        )}
        {!loading && hadiths.length > 0 && (
          <ExportMenuRow>
            <ExportMenu onExport={handleExport} />
          </ExportMenuRow>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-600 border-t-transparent"></div>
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

        {pendingResume && (
          <ResumeReadingModal
            resume={pendingResume}
            onContinue={handleContinue}
            onDismiss={(permanentlyDisable) => {
              void handleDismiss(permanentlyDisable).then(() => {
                persistListPosition();
              });
            }}
          />
        )}
    </PageShell>
  );
}
