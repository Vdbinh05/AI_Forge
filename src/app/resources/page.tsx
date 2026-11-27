'use client';

import { useState } from 'react';
import { ExternalLink, Library } from 'lucide-react';
import {
  SOURCES,
  SOURCE_CATALOG_META,
  fetchReferenceIndex,
  fetchReferencePhaseChunk,
  type ReferenceIndexData,
  type ReferenceLessonPreview,
} from '@/lib/content/curriculum';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { safeExternalUrl } from '@/lib/security/urls';

export default function ResourcesLibraryPage() {
  const [activeTab, setActiveTab] = useState<'sources' | 'reference'>('sources');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const [refIndex, setRefIndex] = useState<ReferenceIndexData | null>(null);
  const [refError, setRefError] = useState('');
  const [loadingRef, setLoadingRef] = useState(false);
  const [selectedPhaseChunk, setSelectedPhaseChunk] = useState('phase-00.json');
  const [loadedChunkLessons, setLoadedChunkLessons] = useState<ReferenceLessonPreview[]>([]);
  const [selectedRefLesson, setSelectedRefLesson] = useState<ReferenceLessonPreview | null>(null);

  const categories = Array.from(new Set(SOURCES.map((s) => s.category)));

  const filteredSources = SOURCES.filter((src) => {
    const matchCategory = categoryFilter === 'ALL' || src.category === categoryFilter;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q || src.title.toLowerCase().includes(q) || src.org.toLowerCase().includes(q);
    return matchCategory && matchQuery;
  });

  const loadChunk = async (phaseFile: string) => {
    setLoadingRef(true);
    setRefError('');
    try {
      const chunk = await fetchReferencePhaseChunk(phaseFile);
      setLoadedChunkLessons(chunk.lessons ?? []);
      setSelectedRefLesson((chunk.lessons ?? [])[0] ?? null);
    } catch (err) {
      setRefError(err instanceof Error ? err.message : 'Lỗi tải phân mảnh phase.');
    } finally {
      setLoadingRef(false);
    }
  };

  const handleOpenReferenceTab = async () => {
    setActiveTab('reference');
    if (!refIndex) {
      setLoadingRef(true);
      setRefError('');
      try {
        const data = await fetchReferenceIndex();
        setRefIndex(data);
      } catch (err) {
        setRefError(err instanceof Error ? err.message : 'Lỗi tải thư viện tham khảo.');
      } finally {
        setLoadingRef(false);
      }
    }
    if (loadedChunkLessons.length === 0) {
      await loadChunk(selectedPhaseChunk);
    }
  };

  const handlePhaseChunkChange = async (phaseFile: string) => {
    setSelectedPhaseChunk(phaseFile);
    await loadChunk(phaseFile);
  };

  const phaseFiles = refIndex?.lessons
    ? Array.from(
        new Set(refIndex.lessons.map((l) => l.chunkFile.split('/').pop() ?? l.chunkFile)),
      ).sort()
    : ['phase-00.json'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Kho Nguồn Học Chính Thức & Thư Viện Tham Khảo Mở
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          {SOURCES.length} tài liệu chính thức đã kiểm tra HTTP 200 (ngày{' '}
          {SOURCE_CATALOG_META.verifiedAt.slice(0, 10)}) cùng kho tham khảo 542 bài đọc gốc
          tải lười (lazy-fetch).
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
        <button
          type="button"
          className={activeTab === 'sources' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          onClick={() => setActiveTab('sources')}
        >
          Nguồn chính thức ({SOURCES.length} mục đã xác minh)
        </button>
        <button
          type="button"
          className={activeTab === 'reference' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          onClick={() => void handleOpenReferenceTab()}
        >
          <Library size={14} aria-hidden="true" />
          <span>Thư viện tham khảo gốc (542 bài · ORIGINAL_ENGLISH)</span>
        </button>
      </div>

      {activeTab === 'sources' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Lọc theo danh mục nguồn"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border px-3 py-1.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="ALL">Tất cả danh mục ({SOURCES.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="search"
              aria-label="Tìm nguồn tài liệu"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên sách, khóa học, tổ chức..."
              className="rounded-md border px-3 py-1.5 text-sm w-64"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSources.map((src) => (
              <article key={src.id} className="surface-card p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      {src.category} · {src.credibility}
                    </div>
                    <h2 className="text-base font-semibold m-0">{src.title}</h2>
                  </div>
                  {(() => {
                    const safeHref = safeExternalUrl(src.url);
                    if (!safeHref) return null;
                    return (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-xs shrink-0 no-underline"
                      >
                        <span>Mở</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    );
                  })()}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Tổ chức: <strong>{src.org}</strong> · Độ khó: {src.difficulty} · Ước tính đọc phần
                  chọn lọc: <span className="tabular-nums">{src.estMinutes} phút</span>
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Chương trọng tâm: {src.chapters.join(' · ')}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Giấy phép: {src.license} · HTTP {src.httpStatus}
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="rounded-md border p-3 text-xs"
            style={{
              backgroundColor: 'var(--warning-soft)',
              borderColor: 'var(--warning)',
            }}
          >
            <strong>Nguồn gốc & Bản dịch trung thực:</strong> Kho này tải lười theo từng Phase từ{' '}
            <code>{refIndex?.sourceRepo ?? 'rohitg00/ai-engineering-from-scratch'}</code> (MIT
            License, trạng thái <code>ORIGINAL_ENGLISH</code> / <code>UNREVIEWED_IMPORT</code>),
            độc lập hoàn toàn với 125 bài học Việt hóa cốt lõi.
          </div>

          {refError && (
            <div className="text-sm" style={{ color: 'var(--danger)' }}>
              {refError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="phase-chunk-select" className="text-xs font-medium">
              Chọn phân mảnh Phase để tải:
            </label>
            <select
              id="phase-chunk-select"
              value={selectedPhaseChunk}
              onChange={(e) => void handlePhaseChunkChange(e.target.value)}
              className="rounded-md border px-3 py-1.5 text-sm font-mono"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {phaseFiles.map((pf) => (
                <option key={pf} value={pf}>
                  {pf}
                </option>
              ))}
            </select>
            {loadingRef && <span className="text-xs">Đang tải dữ liệu...</span>}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="surface-card p-3 space-y-1 max-h-[32rem] overflow-y-auto">
              {loadedChunkLessons.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedRefLesson(item)}
                  className="w-full text-left rounded p-2 text-xs transition-colors"
                  style={{
                    backgroundColor:
                      selectedRefLesson?.id === item.id ? 'var(--accent-soft)' : 'transparent',
                    color:
                      selectedRefLesson?.id === item.id ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <div className="font-semibold">{item.title}</div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {item.translationStatus} · {item.license ?? 'MIT'}
                  </div>
                </button>
              ))}
            </div>

            <div className="surface-card p-5 lg:col-span-2 space-y-4">
              {selectedRefLesson ? (
                <>
                  <div className="border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
                    <h2 className="text-lg font-bold m-0">{selectedRefLesson.title}</h2>
                    <div className="text-xs mt-1 font-mono" style={{ color: 'var(--text-muted)' }}>
                      {selectedRefLesson.originalPath} · {selectedRefLesson.translationStatus} ·{' '}
                      {selectedRefLesson.license}
                    </div>
                  </div>
                  <div className="space-y-4">
                    {(selectedRefLesson.sections ?? []).slice(0, 8).map((sec, idx) => (
                      <div key={idx} className="space-y-1">
                        <h3 className="text-sm font-semibold m-0">{sec.heading}</h3>
                        {sec.body && <MarkdownLesson content={sec.body} />}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Chọn một bài ở danh sách bên trái để đọc nội dung tham khảo tiếng Anh gốc.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
