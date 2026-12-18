'use client';

import { isValidElement, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { safeMarkdownHref } from '@/lib/security/urls';
import { normalizeMarkdownTablesWithMath } from '@/lib/markdown/normalizeTables';
import { MermaidDiagram } from '@/components/MermaidDiagram';
import { CopyablePre } from '@/components/ForgeMotifs';

function extractPlainText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return '';
}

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
      style={{ color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: '0.16em' }}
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
        Hình minh họa kho gốc ({alt || rawSrc || 'sơ đồ'}) — xem giải thích văn bản và mã nguồn bên dưới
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
  const normalizedContent = normalizeMarkdownTablesWithMath(content);

  if (inline) {
    return (
      <span className="prose-inline break-words [overflow-wrap:anywhere]">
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
          {normalizedContent}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div className="prose-lesson space-y-3">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        skipHtml
        components={{
          table({ children }) {
            return (
              <div
                className="table-scroll-container my-3 w-full max-w-full overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="Bảng dữ liệu"
              >
                <table>{children}</table>
              </div>
            );
          },
          th({ children, ...props }) {
            return (
              <th
                scope="col"
                className="min-w-[9.5rem] first:min-w-[7rem]"
                {...props}
              >
                {children}
              </th>
            );
          },
          td({ children, ...props }) {
            return (
              <td
                className="min-w-[9.5rem] first:min-w-[7rem]"
                {...props}
              >
                {children}
              </td>
            );
          },
          a: renderMarkdownLink,
          img: renderMarkdownImage,
          pre({ node, children, ...props }) {
            const firstChild = node?.children?.[0];
            const hastClasses =
              firstChild && firstChild.type === 'element'
                ? firstChild.properties?.className
                : undefined;
            const hasMermaidClass =
              Array.isArray(hastClasses) &&
              hastClasses.some((c) => typeof c === 'string' && c.includes('language-mermaid'));
            const isMermaidChild =
              hasMermaidClass ||
              (isValidElement(children) && children.type === MermaidDiagram);
            if (isMermaidChild) {
              return <>{children}</>;
            }
            const rawCode = extractPlainText(children).replace(/\n$/, '');
            return (
              <CopyablePre rawText={rawCode} {...props}>
                {children}
              </CopyablePre>
            );
          },
          code({ className, children, ...props }) {
            const isMermaid = typeof className === 'string' && className.includes('language-mermaid');
            if (isMermaid) {
              return <MermaidDiagram code={String(children).replace(/\n$/, '')} />;
            }
            return (
              <code
                className={['break-words', className].filter(Boolean).join(' ')}
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}
