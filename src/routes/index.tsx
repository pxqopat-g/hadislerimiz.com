import React, { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ErrorPage } from '../pages/ErrorPage';

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[40vh] text-gray-500" role="status" aria-live="polite">
      Yükleniyor...
    </div>
  );
}

function suspense(page: React.ReactNode) {
  return <Suspense fallback={<PageLoader />}>{page}</Suspense>;
}

const App = lazy(() => import('../App'));
const PrayerTimes = lazy(() => import('../pages/PrayerTimes').then((m) => ({ default: m.PrayerTimes })));
const ReligiousCalendar = lazy(() =>
  import('../pages/ReligiousCalendar').then((m) => ({ default: m.ReligiousCalendar }))
);
const Contact = lazy(() => import('../pages/Contact').then((m) => ({ default: m.Contact })));
const DataSources = lazy(() => import('../pages/DataSources').then((m) => ({ default: m.DataSources })));
const BlogList = lazy(() => import('../pages/BlogList').then((m) => ({ default: m.BlogList })));
const BlogPostPage = lazy(() => import('../pages/BlogPost').then((m) => ({ default: m.BlogPostPage })));
const Quran = lazy(() => import('../pages/Quran').then((m) => ({ default: m.Quran })));
const Hadiths = lazy(() => import('../pages/Hadiths').then((m) => ({ default: m.Hadiths })));
const HadithDetail = lazy(() => import('../pages/HadithDetail').then((m) => ({ default: m.HadithDetail })));
const Categories = lazy(() => import('../pages/Categories').then((m) => ({ default: m.Categories })));
const Search = lazy(() => import('../pages/Search').then((m) => ({ default: m.Search })));
const Sources = lazy(() => import('../pages/Sources').then((m) => ({ default: m.Sources })));
const CollectionDetail = lazy(() =>
  import('../pages/CollectionDetail').then((m) => ({ default: m.CollectionDetail }))
);
const TagHadiths = lazy(() => import('../pages/TagHadiths').then((m) => ({ default: m.TagHadiths })));
const Narrators = lazy(() => import('../pages/Narrators').then((m) => ({ default: m.Narrators })));
const Membership = lazy(() => import('../pages/Membership').then((m) => ({ default: m.Membership })));
const AdminDashboard = lazy(() =>
  import('../pages/Admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const ForgotPassword = lazy(() =>
  import('../pages/ForgotPassword').then((m) => ({ default: m.ForgotPassword }))
);
const ResetPassword = lazy(() =>
  import('../pages/ResetPassword').then((m) => ({ default: m.ResetPassword }))
);
const VerifyEmail = lazy(() => import('../pages/VerifyEmail').then((m) => ({ default: m.VerifyEmail })));
const VerifyEmailChange = lazy(() =>
  import('../pages/VerifyEmailChange').then((m) => ({ default: m.VerifyEmailChange }))
);
const Favorites = lazy(() => import('../pages/Favorites').then((m) => ({ default: m.Favorites })));
const ReadingHistory = lazy(() =>
  import('../pages/ReadingHistory').then((m) => ({ default: m.ReadingHistory }))
);
const Faq = lazy(() => import('../pages/Faq').then((m) => ({ default: m.Faq })));
const Legal = lazy(() => import('../pages/Legal').then((m) => ({ default: m.Legal })));

const BookHadiths = () => suspense(<TagHadiths tagType="book" />);
const NarratorHadiths = () => suspense(<TagHadiths tagType="narrator" />);

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <Layout />,
      errorElement: <ErrorPage />,
      children: [
        { index: true, element: suspense(<App />) },
        { path: 'namaz-vakitleri', element: suspense(<PrayerTimes />) },
        { path: 'dini-gunler', element: suspense(<ReligiousCalendar />) },
        { path: 'iletisim', element: suspense(<Contact />) },
        { path: 'veri-kaynaklari', element: suspense(<DataSources />) },
        { path: 'sss', element: suspense(<Faq />) },
        { path: 'yasal', element: suspense(<Legal />) },
        { path: 'blog', element: suspense(<BlogList />) },
        { path: 'blog/:slug', element: suspense(<BlogPostPage />) },
        { path: 'kuran', element: suspense(<Quran />) },
        { path: 'kuran/:surahSlug', element: suspense(<Quran />) },
        { path: 'kuran/:surahSlug/:verseNumber', element: suspense(<Quran />) },
        { path: 'hadisler', element: suspense(<Hadiths />) },
        { path: 'hadisler/kategori/:categorySlug', element: suspense(<Hadiths />) },
        { path: 'hadisler/:id', element: suspense(<HadithDetail />) },
        { path: 'hadisler/:id/:slug', element: suspense(<HadithDetail />) },
        { path: 'kategoriler', element: suspense(<Categories />) },
        { path: 'arama', element: suspense(<Search />) },
        { path: 'kaynaklar', element: suspense(<Sources />) },
        { path: 'kaynaklar/:collectionSlug', element: suspense(<CollectionDetail />) },
        { path: 'kaynaklar/kitap/:bookSlug', element: <BookHadiths /> },
        { path: 'nakledenler', element: suspense(<Narrators />) },
        { path: 'nakledenler/:narratorSlug', element: <NarratorHadiths /> },
        { path: 'giris', element: suspense(<Membership />) },
        { path: 'sifremi-unuttum', element: suspense(<ForgotPassword />) },
        { path: 'sifre-sifirla', element: suspense(<ResetPassword />) },
        { path: 'dogrula', element: suspense(<VerifyEmail />) },
        { path: 'eposta-degistir', element: suspense(<VerifyEmailChange />) },
        { path: 'favorilerim', element: suspense(<Favorites />) },
        { path: 'gecmisim', element: suspense(<ReadingHistory />) },
      ],
    },
    { path: 'admin', element: suspense(<AdminDashboard />) },
  ],
  {
    future: {
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    },
  }
);

const AppRouter = () => {
  return (
    <RouterProvider
      router={router}
      future={{
        v7_startTransition: true,
      }}
    />
  );
};

export default AppRouter;

export { AppRouter };
