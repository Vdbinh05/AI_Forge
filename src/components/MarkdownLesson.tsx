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
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
