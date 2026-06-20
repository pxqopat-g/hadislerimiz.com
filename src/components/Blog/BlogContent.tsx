import React, { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DOMPurify from 'dompurify';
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
  const normalized = useMemo(() => normalizeBlogContent(content), [content]);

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

    const handleClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a[href^="#"]');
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
  }, [normalized.content, normalized.format]);

  if (normalized.format === 'html') {
    const sanitized = DOMPurify.sanitize(normalized.content, {
      USE_PROFILES: { html: true },
    });

    return (
      <div
        ref={containerRef}
        className={className}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    );
  }

  return (
    <div ref={containerRef} className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: MarkdownLink,
        }}
      >
        {normalized.content}
      </ReactMarkdown>
    </div>
  );
}
