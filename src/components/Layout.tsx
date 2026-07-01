import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { BayramSiteBanner } from './Calendar/BayramSiteBanner';
import { TodayReligiousEventsProvider, useTodayReligiousEvents } from '../hooks/useTodayReligiousEvents';
import { AccessibilityProvider, useAccessibility } from './Accessibility/AccessibilityProvider';
import { AccessibilityToolbar } from './Accessibility/AccessibilityToolbar';
import { consumeSkipScrollTop } from '../services/readingResumeService';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (consumeSkipScrollTop()) return;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function LayoutContent() {
  const { isBayramDay } = useTodayReligiousEvents();
  const { settings } = useAccessibility();
  const applyBayramTheme = isBayramDay && settings.siteTheme === 'classic';

  return (
    <>
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-amber-600 focus:text-white focus:rounded-lg focus:text-sm focus:font-medium"
      >
        İçeriğe atla
      </a>
      <Header />
      <main
        id="main-content"
        className={`content-container overflow-x-hidden max-w-[100vw] ${applyBayramTheme ? 'bayram-theme' : ''}`}
      >
        <BayramSiteBanner />
        <Outlet />
      </main>
      <Footer />
      <AccessibilityToolbar />
    </>
  );
}

export function Layout() {
  return (
    <AccessibilityProvider>
      <TodayReligiousEventsProvider>
        <LayoutContent />
      </TodayReligiousEventsProvider>
    </AccessibilityProvider>
  );
}