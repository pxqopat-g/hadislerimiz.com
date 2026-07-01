import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DOMPurify from 'dompurify';
import { ImageLightbox, type LightboxImage } from '../ImageLightbox';
import { normalizeBlogContent } from '../../utils/blogContentUtils';

interface BlogContentProps {
  content: string;
  className?: string;
}

function scrollToHashTarget(hash: string): boolean {
  if (!hash.startsWith('#')) {
    return false;
  }

  const id = decodeURIComponent(hash.slice(1));
  const target = document.getElementById(id);
  if (!target) {
    return false;
  }

  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${window.location.search}${hash}`,
  );

  return true;
}

function MarkdownLink({
  href,
  children,
  onClick,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const url = href ?? '';

  if (url.startsWith('#')) {
    return (
      <a
        href={url}
        onClick={(event) => {
          if (scrollToHashTarget(url)) {
            event.preventDefault();
          }
          onClick?.(event);
        }}
        {...props}
      >
        {children}
      </a>
    );
  }

  const isInternal = url.startsWith('/') && !url.startsWith('//');

  if (isInternal) {
    return (
      <Link to={url} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" onClick={onClick} {...props}>
      {children}
    </a>
  );
}

export function BlogContent({ content, className = 'blog-content max-w-none' }: BlogContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
  const normalized = useMemo(() => normalizeBlogContent(content), [content]);

  const openLightbox = useCallback((src: string, alt: string) => {
    if (!src) return;
    setLightbox({ src, alt: alt || 'Blog görseli' });
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) {
      return;
    }

    const timer = window.setTimeout(() => {
      scrollToHashTarget(hash);
    }, 100);

    return () => window.clearTimeout(timer);
  }, [normalized.content]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const images = container.querySelectorAll('img');
    images.forEach((img) => {
      img.setAttribute('data-zoomable', 'true');
    });

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      const img = target.closest('img');
      if (img && container.contains(img)) {
        const src = img.getAttribute('src');
        if (src) {
          event.preventDefault();
          openLightbox(src, img.getAttribute('alt') ?? '');
          return;
        }
      }

      const anchor = target.closest('a[href^="#"]');
      if (!anchor || !container.contains(anchor)) {
        return;
      }

      const href = anchor.getAttribute('href');
      if (href && scrollToHashTarget(href)) {
        event.preventDefault();
      }
    };

    container.addEventListener('click', handleClick);
    return () => container.removeEventListener('click', handleClick);
  }, [normalized.content, normalized.format, openLightbox]);

  const markdownImage = useCallback(
    ({ src, alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
      <img
        {...props}
        src={src}
        alt={alt ?? ''}
        data-zoomable="true"
        className="cursor-zoom-in transition-transform duration-200 hover:scale-[1.02]"
        onClick={() => {
          if (typeof src === 'string') {
            openLightbox(src, alt ?? '');
          }
        }}
      />
    ),
    [openLightbox],
  );

  if (normalized.format === 'html') {
    const sanitized = DOMPurify.sanitize(normalized.content, {
      USE_PROFILES: { html: true },
    });

    return (
      <>
        <div
          ref={containerRef}
          className={className}
          dangerouslySetInnerHTML={{ __html: sanitized }}
        />
        <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} />
      </>
    );
  }

  return (
    <>
      <div ref={containerRef} className={className}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: MarkdownLink,
            img: markdownImage,
          }}
        >
          {normalized.content}
        </ReactMarkdown>
      </div>
      <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} />
    </>
  );
}
