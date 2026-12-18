import Link from 'next/link';
import { BookOpen, FlaskConical } from 'lucide-react';
import { LAB_CATALOG, LAB_HONEST_DISCLOSURE } from '@/lib/labs/engines';

export default function LabsCatalogPage() {
  return (
    <div className="space-y-5">
      <header className="study-page-heading">
        <div>
          <h1>{LAB_CATALOG.length} Phòng thí nghiệm Tương tác Toán &amp; AI</h1>
          <p>
            Đồ thị SVG cập nhật tức thì theo thanh trượt tham số, kèm thí nghiệm gợi ý và câu hỏi kiểm tra bản chất trước khi viết code PyTorch.
          </p>
        </div>
      </header>

      <div
        className="rounded-md border px-3.5 py-2.5 text-xs"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-secondary)',
        }}
      >
        <strong style={{ color: 'var(--text-primary)' }}>Phạm vi mô phỏng trung thực:</strong>{' '}
        {LAB_HONEST_DISCLOSURE}. Các bài huấn luyện GPU thật trên RTX 4060 8GB nằm ở mục Dự án cục bộ.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {LAB_CATALOG.map((lab) => (
          <article key={lab.id} className="surface-card p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Lab {String(lab.number).padStart(2, '0')} · {lab.phaseId}
              </div>
              <h2 className="text-base font-semibold m-0">{lab.titleVi}</h2>
              <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lab.summaryVi}
              </p>
            </div>
            <div
              className="pt-2.5 border-t flex items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <Link
                href={`/learn/${lab.linkedLessonId}`}
                className="text-xs inline-flex items-center gap-1 no-underline hover:underline"
                style={{ color: 'var(--text-muted)' }}
              >
                <BookOpen size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>{lab.linkedLessonId}</span>
              </Link>
              <Link href={`/labs/${lab.id}`} className="btn-primary text-xs no-underline">
                <FlaskConical size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Mở mô phỏng</span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
