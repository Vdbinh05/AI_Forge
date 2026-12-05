'use client';

import type { ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { safeMarkdownHref } from '@/lib/security/urls';

function renderMarkdownLink({
  href,
  children,
}: {
  href?: string;
  children?: ReactNode;
}) {
  const safeHref = safeMarkdownHref(href);
  if (!safeHref) return <span>{children}</span>;
  const isExternal = safeHref.startsWith('http');
  return (
    <a
      href={safeHref}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      style={{ color: 'var(--accent)', textDecoration: 'underline' }}
    >
      {children}
    </a>
  );
}

function renderMarkdownImage({
  src,
  alt,
}: {
  src?: string | Blob;
  alt?: string;
}) {
  const rawSrc = typeof src === 'string' ? src.trim() : '';
  const safeSrc = safeMarkdownHref(rawSrc);
  if (!safeSrc) {
    return (
      <span
        className="inline-block rounded border px-2.5 py-1.5 text-xs my-1"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-muted)',
        }}
      >
        [Hình minh họa kho gốc ({alt || rawSrc || 'diagram'}) — lược bỏ tệp nhị phân ngoại tuyến, xem giải thích văn bản &amp; mã nguồn bên dưới]
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safeSrc}
      alt={alt ?? ''}
      loading="lazy"
      className="max-w-full rounded border my-2"
      style={{ borderColor: 'var(--border-hairline)' }}
    />
  );
}

export function MarkdownLesson({
  content,
  inline = false,
}: {
  content: string;
  inline?: boolean;
}) {
  if (inline) {
    return (
      <span className="prose-inline">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          skipHtml
          components={{
            p({ children }) {
              return <span>{children}</span>;
            },
            a: renderMarkdownLink,
            img: renderMarkdownImage,
          }}
        >
          {content}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div className="prose-lesson text-sm md:text-base leading-relaxed space-y-3">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        skipHtml
        components={{
          table({ children }) {
            return (
              <div className="table-scroll-container my-3">
                <table>{children}</table>
              </div>
            );
          },
          a: renderMarkdownLink,
          img: renderMarkdownImage,
          code({ className, children, ...props }) {
            const isMermaid = typeof className === 'string' && className.includes('language-mermaid');
            if (isMermaid) {
              return (
                <figure
                  aria-label="Sơ đồ luồng Mermaid"
                  className="rounded-md border p-3 my-2 space-y-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <figcaption
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--accent)' }}
                  >
                    Sơ đồ luồng kiến trúc (Mermaid Flow Specification)
                  </figcaption>
                  <code className="block font-mono text-xs whitespace-pre overflow-x-auto" {...props}>
                    {children}
                  </code>
                </figure>
              );
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
