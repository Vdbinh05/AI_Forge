'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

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
            a({ href, children }) {
              const safeHref =
                href &&
                (href.startsWith('https://') ||
                  href.startsWith('http://') ||
                  href.startsWith('/'))
                  ? href
                  : undefined;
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
            },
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
          a({ href, children }) {
            const safeHref =
              href && (href.startsWith('https://') || href.startsWith('http://') || href.startsWith('/'))
                ? href
                : undefined;
            if (!safeHref) {
              return <span>{children}</span>;
            }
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
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
