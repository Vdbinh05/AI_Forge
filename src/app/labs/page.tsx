import Link from 'next/link';
import { FlaskConical } from 'lucide-react';
import { LAB_CATALOG, LAB_HONEST_DISCLOSURE } from '@/lib/labs/engines';

export default function LabsCatalogPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          15 Phòng thí nghiệm Tương tác Toán & AI
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          {LAB_HONEST_DISCLOSURE}. Từng mô phỏng giúp bạn nhìn thấy trực diện phép tính vector, ma
          trận, gradient descent, tích chập 2D, attention và IoU/Dice trước khi viết PyTorch.
        </p>
      </div>

      <div
        className="rounded-md border px-3.5 py-2.5 text-xs"
        style={{
          backgroundColor: 'var(--warning-soft)',
          borderColor: 'var(--warning)',
          color: 'var(--text-primary)',
        }}
      >
        <strong>Minh bạch phạm vi mô phỏng:</strong> {LAB_HONEST_DISCLOSURE}. Các mô hình lớn trên
        RTX 4060 8GB sẽ được hướng dẫn chạy bằng `.venv` PyTorch cục bộ.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {LAB_CATALOG.map((lab) => (
          <article key={lab.id} className="surface-card p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                Lab {lab.number} · {lab.phaseId}
              </div>
              <h2 className="text-base font-semibold m-0">{lab.titleVi}</h2>
              <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                {lab.summaryVi}
              </p>
            </div>
            <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
              <Link href={`/learn/${lab.linkedLessonId}`} className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {lab.linkedLessonId}
              </Link>
              <Link href={`/labs/${lab.id}`} className="btn-primary text-xs no-underline">
                <FlaskConical size={14} aria-hidden="true" />
                <span>Mở mô phỏng</span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
