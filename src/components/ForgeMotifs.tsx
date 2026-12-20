'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

export type SalamanderPose = 'start' | 'resume' | 'stamp';

const POSE_META: Record<
  SalamanderPose,
  { webp: string; png: string; width: number; height: number; defaultAlt: string }
> = {
  start: {
    webp: '/brand/salamander-start.webp',
    png: '/brand/salamander-start.png',
    width: 680,
    height: 665,
    defaultAlt: 'Kỳ giông lửa bên bàn thử nghiệm xoay khối dữ liệu chuẩn bị học bài đầu tiên',
  },
  resume: {
    webp: '/brand/salamander-resume.webp',
    png: '/brand/salamander-resume.png',
    width: 680,
    height: 782,
    defaultAlt: 'Kỳ giông lửa dùng đuôi giữ trang sổ kỹ thuật đang học dở',
  },
  stamp: {
    webp: '/brand/salamander-stamp.webp',
    png: '/brand/salamander-stamp.png',
    width: 680,
    height: 637,
    defaultAlt: 'Kỳ giông lửa đóng dấu xác nhận hoàn thành chặng học',
  },
};

export function SalamanderIllustration({
  pose,
  alt,
  decorative = false,
  priority = false,
  className = '',
  widthPx = 148,
}: {
  pose: SalamanderPose;
  alt?: string;
  decorative?: boolean;
  priority?: boolean;
  className?: string;
  widthPx?: number;
}) {
  const spec = POSE_META[pose];
  const heightPx = Math.round((spec.height / spec.width) * widthPx);

  return (
    <picture className={className}>
      <source srcSet={spec.webp} type="image/webp" />
      <img
        src={spec.png}
        alt={decorative ? '' : (alt ?? spec.defaultAlt)}
        aria-hidden={decorative || undefined}
        width={widthPx}
        height={heightPx}
        loading={priority ? undefined : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        style={{
          inlineSize: `${widthPx}px`,
          blockSize: 'auto',
          aspectRatio: `${spec.width} / ${spec.height}`,
        }}
      />
    </picture>
  );
}

/**
 * Signature terracotta dog-ear bookmark indicator (Section 03).
 * Used strictly on the single current learning item on /dashboard, /learn, and /roadmap.
 */
export function PageFoldBadge({ label = 'Đang học' }: { label?: string }) {
  return (
    <span className="page-fold-ribbon">
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d="M2 1.5H8.2L10.5 3.8V10.5L6.25 8.2L2 10.5V1.5Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M7.8 1.5V4.2H10.5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span>{label}</span>
    </span>
  );
}

export function CopyablePre({
  children,
  rawText,
  ...rest
}: {
  children: ReactNode;
  rawText: string;
} & React.HTMLAttributes<HTMLPreElement>) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleCopiedReset = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setCopied(false);
    }, 1800);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      scheduleCopiedReset();
    } catch {
      const ta = document.createElement('textarea');
      ta.value = rawText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      scheduleCopiedReset();
    }
  };

  return (
    <div className="code-copy-frame">
      <pre tabIndex={0} {...rest}>
        {children}
      </pre>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="code-copy-btn"
        aria-label={copied ? 'Đã sao chép mã nguồn' : 'Sao chép mã nguồn'}
      >
        {copied ? (
          <Check size={12} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Copy size={12} strokeWidth={1.5} aria-hidden="true" />
        )}
        <span aria-live="polite">{copied ? 'Đã chép' : 'Sao chép'}</span>
      </button>
    </div>
  );
}
