import { useEffect } from 'react';
import { siteConfig } from '../constants/siteConfig';

interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogType?: string;
  ogImage?: string;
  noindex?: boolean;
  jsonLd?: object;
}

const BASE_URL = 'https://www.hadislerimiz.com';
const SITE_NAME = siteConfig.titleSuffix;
const DEFAULT_OG_IMAGE = `${BASE_URL}/pictures/og-default.png`;

export function useSEO({
  title,
  description,
  canonical,
  ogTitle,
  ogDescription,
  ogType = 'website',
  ogImage,
  noindex = false,
  jsonLd,
}: SEOProps = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : siteConfig.defaultTitle;
    document.title = fullTitle;

    setMeta('name', 'description', description || '');
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    const resolvedImage = ogImage
      ? (ogImage.startsWith('http') ? ogImage : `${BASE_URL}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`)
      : DEFAULT_OG_IMAGE;

    setMeta('property', 'og:title', ogTitle || fullTitle);
    setMeta('property', 'og:description', ogDescription || description || '');
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:site_name', SITE_NAME);
    setMeta('property', 'og:locale', 'tr_TR');
    setMeta('property', 'og:image', resolvedImage);
    if (canonical) {
      setMeta('property', 'og:url', `${BASE_URL}${canonical}`);
    }

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', ogTitle || fullTitle);
    setMeta('name', 'twitter:description', ogDescription || description || '');
    setMeta('name', 'twitter:image', resolvedImage);

    setCanonical(canonical ? `${BASE_URL}${canonical}` : BASE_URL + '/');

    const existingJsonLd = document.getElementById('page-jsonld');
    if (existingJsonLd) existingJsonLd.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'page-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const s = document.getElementById('page-jsonld');
      if (s) s.remove();
    };
  }, [title, description, canonical, ogTitle, ogDescription, ogType, ogImage, noindex, jsonLd]);
}

function setMeta(attrName: string, attrValue: string, content: string) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}
