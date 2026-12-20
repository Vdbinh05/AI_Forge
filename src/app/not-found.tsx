import Link from 'next/link';
import { ArrowLeft, BookOpen, LayoutDashboard } from 'lucide-react';
import { SalamanderIllustration } from '@/components/ForgeMotifs';

export default function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto py-8 space-y-5">
      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <span
              className="inline-block rounded px-2 py-0.5 font-mono text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              HTTP 404 · Không tìm thấy nội dung
            </span>
            <h1 className="text-2xl font-semibold tracking-tight m-0">
              Trang hoặc mục học tập không tồn tại
            </h1>
            <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Đường dẫn bạn vừa mở không khớp với bài học, bài tập, phòng thí nghiệm, dự án hoặc
              cổng đánh giá nào trong chương trình AI Forge hiện hành.
            </p>
          </div>
          <SalamanderIllustration pose="start" widthPx={88} decorative />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link href="/dashboard" className="btn-primary no-underline">
            <LayoutDashboard size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Về Bàn học</span>
          </Link>
          <Link href="/learn" className="btn-secondary no-underline">
            <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Mở Kho bài học</span>
          </Link>
          <Link href="/roadmap" className="btn-secondary no-underline">
            <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Xem Lộ trình học</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
