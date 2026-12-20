'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Library, Search } from 'lucide-react';
import {
  GRAPH_LESSONS,
  SOURCES,
  SOURCE_CATALOG_META,
  fetchReferenceIndex,
  fetchReferencePhaseChunk,
  type ReferenceIndexData,
  type ReferenceIndexLessonEntry,
  type ReferenceLessonPreview,
} from '@/lib/content/curriculum';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { safeExternalUrl } from '@/lib/security/urls';

const ENABLE_REFERENCE_ARCHIVE = process.env.NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE !== 'false';

const UPSTREAM_PHASE_LABELS: Record<string, string> = {
  'phase-00.json': 'Upstream 00 — Setup & Tooling (13 bài · ORIGINAL_ENGLISH)',
  'phase-01.json': 'Upstream 01 — Math Foundations (22 bài · khác Core Phase 1 Python)',
  'phase-02.json': 'Upstream 02 — ML Fundamentals (21 bài · khác Core Phase 2 Data Stack)',
  'phase-03.json': 'Upstream 03 — Deep Learning Core (13 bài · ORIGINAL_ENGLISH)',
  'phase-04.json': 'Upstream 04 — Computer Vision (28 bài · đối chiếu Core Phase 6)',
  'phase-05.json': 'Upstream 05 — NLP Foundations to Advanced (29 bài · ORIGINAL_ENGLISH)',
  'phase-06.json': 'Upstream 06 — Speech & Audio (17 bài · ORIGINAL_ENGLISH)',
  'phase-07.json': 'Upstream 07 — Transformers Deep Dive (16 bài · đối chiếu Phase 9)',
  'phase-08.json': 'Upstream 08 — Generative AI (15 bài · ORIGINAL_ENGLISH)',
  'phase-09.json': 'Upstream 09 — Reinforcement Learning (12 bài · ORIGINAL_ENGLISH)',
  'phase-10.json': 'Upstream 10 — LLMs from Scratch (24 bài · ORIGINAL_ENGLISH)',
  'phase-11.json': 'Upstream 11 — LLM Engineering & RAG (17 bài · đối chiếu Phase 8)',
  'phase-12.json': 'Upstream 12 — Multimodal AI & VLMs (25 bài · đối chiếu Phase 9)',
  'phase-13.json': 'Upstream 13 — Tools & Protocols (45 bài · ORIGINAL_ENGLISH)',
  'phase-14.json': 'Upstream 14 — Agent Engineering (54 bài · ORIGINAL_ENGLISH)',
  'phase-15.json': 'Upstream 15 — Autonomous Systems (22 bài · ORIGINAL_ENGLISH)',
  'phase-16.json': 'Upstream 16 — Multi-Agent & Swarms (25 bài · ORIGINAL_ENGLISH)',
  'phase-17.json': 'Upstream 17 — Infrastructure & Production (29 bài · ORIGINAL_ENGLISH)',
  'phase-18.json': 'Upstream 18 — Ethics, Safety & Alignment (30 bài · ORIGINAL_ENGLISH)',
  'phase-19.json': 'Upstream 19 — Capstone Projects (85 bài · ORIGINAL_ENGLISH)',
};

function formatPhaseChunkOption(fileName: string): string {
  return UPSTREAM_PHASE_LABELS[fileName] ?? `${fileName} (ORIGINAL_ENGLISH)`;
}

export default function ResourcesLibraryPage() {
  const [activeTab, setActiveTab] = useState<'sources' | 'reference'>('sources');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [refQuery, setRefQuery] = useState('');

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

  const loadChunk = useCallback(async (phaseFile: string, targetLessonId?: string) => {
    setLoadingRef(true);
    setRefError('');
    try {
      const chunk = await fetchReferencePhaseChunk(phaseFile);
      const lessons = chunk.lessons ?? [];
      setLoadedChunkLessons(lessons);
      if (targetLessonId) {
        const matched = lessons.find((item) => item.id === targetLessonId);
        setSelectedRefLesson(matched ?? lessons[0] ?? null);
      } else {
        setSelectedRefLesson(lessons[0] ?? null);
      }
    } catch (err) {
      setRefError(err instanceof Error ? err.message : 'Lỗi tải phân mảnh phase.');
    } finally {
      setLoadingRef(false);
    }
  }, []);

  const handleOpenReferenceTab = useCallback(
    async (initialSearch?: string) => {
      if (!ENABLE_REFERENCE_ARCHIVE) return;
      setActiveTab('reference');
      let loadedIndex = refIndex;
      if (!loadedIndex) {
        setLoadingRef(true);
        setRefError('');
        try {
          loadedIndex = await fetchReferenceIndex();
          setRefIndex(loadedIndex);
        } catch (err) {
          setRefError(err instanceof Error ? err.message : 'Lỗi tải thư viện tham khảo.');
        } finally {
          setLoadingRef(false);
        }
      }
      if (initialSearch && loadedIndex?.lessons) {
        const q = initialSearch.trim().toLowerCase();
        const hit = loadedIndex.lessons.find(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.id.toLowerCase().includes(q) ||
            l.originalPath.toLowerCase().includes(q),
        );
        if (hit) {
          const chunkFile = hit.chunkFile.split('/').pop() ?? hit.chunkFile;
          setSelectedPhaseChunk(chunkFile);
          await loadChunk(chunkFile, hit.id);
          return;
        }
      }
      if (loadedChunkLessons.length === 0) {
        await loadChunk(selectedPhaseChunk);
      }
    },
    [loadChunk, loadedChunkLessons.length, refIndex, selectedPhaseChunk],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get('tab');
    const urlQ = params.get('q') ?? '';
    if (!urlTab && !urlQ) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (urlTab === 'reference' && ENABLE_REFERENCE_ARCHIVE) {
        if (urlQ) setRefQuery(urlQ);
        void handleOpenReferenceTab(urlQ);
      } else if (urlQ) {
        setQuery(urlQ);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhaseChunkChange = async (phaseFile: string) => {
    setSelectedPhaseChunk(phaseFile);
    await loadChunk(phaseFile);
  };

  const handleSelectGlobalRefHit = async (entry: ReferenceIndexLessonEntry) => {
    const chunkFile = entry.chunkFile.split('/').pop() ?? entry.chunkFile;
    if (chunkFile !== selectedPhaseChunk || loadedChunkLessons.length === 0) {
      setSelectedPhaseChunk(chunkFile);
      await loadChunk(chunkFile, entry.id);
    } else {
      const matched = loadedChunkLessons.find((item) => item.id === entry.id);
      if (matched) setSelectedRefLesson(matched);
      else await loadChunk(chunkFile, entry.id);
    }
  };

  const phaseFiles = refIndex?.lessons
    ? Array.from(
        new Set(refIndex.lessons.map((l) => l.chunkFile.split('/').pop() ?? l.chunkFile)),
      ).sort()
    : Object.keys(UPSTREAM_PHASE_LABELS);

  const normalizedRefQuery = refQuery.trim().toLowerCase();
  const globalRefMatches = useMemo(() => {
    if (!normalizedRefQuery || !refIndex?.lessons) return [];
    return refIndex.lessons
      .filter((entry) => {
        if (entry.title.toLowerCase().includes(normalizedRefQuery)) return true;
        if (entry.id.toLowerCase().includes(normalizedRefQuery)) return true;
        if (entry.originalPath.toLowerCase().includes(normalizedRefQuery)) return true;
        if (entry.description?.toLowerCase().includes(normalizedRefQuery)) return true;
        if (entry.keywords?.some((kw) => kw.toLowerCase().includes(normalizedRefQuery))) return true;
        return false;
      })
      .slice(0, 60);
  }, [normalizedRefQuery, refIndex]);

  const sectionsToRender = selectedRefLesson?.sections ?? [];

  return (
    <div className="space-y-5">
      <header className="study-page-heading">
        <div>
          <h1>Kho Nguồn Học Chính Thức &amp; Thư Viện Tham Khảo Mở</h1>
          <p>
            {SOURCES.length} tài liệu chính thức đã kiểm tra HTTP 200 (ngày{' '}
            {SOURCE_CATALOG_META.verifiedAt.slice(0, 10)})
            {ENABLE_REFERENCE_ARCHIVE
              ? ' cùng kho tham khảo 542 bài đọc gốc tải lười (lazy-fetch).'
              : '.'}
          </p>
        </div>
      </header>

      {/* View Switcher */}
      <div className="flex flex-wrap gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
        <button
          type="button"
          aria-pressed={activeTab === 'sources'}
          className={activeTab === 'sources' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          onClick={() => setActiveTab('sources')}
        >
          Nguồn chính thức ({SOURCES.length} mục đã xác minh)
        </button>
        {ENABLE_REFERENCE_ARCHIVE && (
          <button
            type="button"
            aria-pressed={activeTab === 'reference'}
            className={activeTab === 'reference' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
            onClick={() => void handleOpenReferenceTab()}
          >
            <Library size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Thư viện tham khảo gốc (542 bài · ORIGINAL_ENGLISH)</span>
          </button>
        )}
      </div>

      {activeTab === 'sources' ? (
        <div className="space-y-4">
          <div className="catalog-controls">
            <div className="catalog-filter">
              <label htmlFor="source-category-select" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Danh mục nguồn
              </label>
              <select
                id="source-category-select"
                aria-label="Lọc theo danh mục nguồn"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="ALL">Tất cả danh mục ({SOURCES.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="catalog-filter">
              <label htmlFor="source-search-input" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Tìm nguồn tài liệu
              </label>
              <input
                id="source-search-input"
                type="search"
                aria-label="Tìm nguồn tài liệu"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên sách, khóa học, tổ chức..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSources.map((src) => (
              <article key={src.id} className="surface-card p-5 space-y-2">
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
                        <ExternalLink size={12} strokeWidth={1.5} aria-hidden="true" />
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
                <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  Giấy phép: {src.license} · HTTP {src.httpStatus}
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="rounded-md border p-3.5 text-xs space-y-1"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
          >
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Nguồn gốc &amp; Trạng thái kiểm duyệt trung thực:</strong> Kho tham khảo gồm{' '}
              <strong>542 bài đọc tiếng Anh gốc</strong> nhập từ{' '}
              <code>{refIndex?.sourceRepo ?? 'rohitg00/ai-engineering-from-scratch'}</code> (MIT
              License, commit <code>{(refIndex?.sourceCommit ?? 'f5c9b4ac').slice(0, 8)}</code>).
            </div>
            <div>
              Nhãn minh bạch: <code>ORIGINAL_ENGLISH</code> · <code>UNREVIEWED_IMPORT</code> ·{' '}
              <code>0 HUMAN_REVIEWED</code>. Cấu trúc <code>Upstream 00..19</code> tách biệt hoàn toàn với {GRAPH_LESSONS.length} bài học Việt hóa hoạt động và không tính vào trần 420 phút/tuần.
            </div>
          </div>

          {refError && (
            <div role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
              {refError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-end">
            <div className="space-y-1">
              <label htmlFor="phase-chunk-select" className="block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Chọn chủ đề kho gốc (Upstream Phase 00–19):
              </label>
              <select
                id="phase-chunk-select"
                value={selectedPhaseChunk}
                onChange={(e) => void handlePhaseChunkChange(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {phaseFiles.map((pf) => (
                  <option key={pf} value={pf}>
                    {formatPhaseChunkOption(pf)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="ref-library-search" className="block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Tìm kiếm xuyên suốt 542 bài đọc tham khảo (tiêu đề, từ khóa, đường dẫn):
              </label>
              <div className="relative">
                <Search
                  size={14}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="absolute left-3 top-3"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  id="ref-library-search"
                  type="search"
                  value={refQuery}
                  onChange={(e) => setRefQuery(e.target.value)}
                  placeholder="Ví dụ: attention, backpropagation, quantization, rag, lora..."
                  className="w-full rounded-md border pl-8 pr-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>
          </div>

          {loadingRef && (
            <div role="status" className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Đang tải phân mảnh tài liệu tham khảo...
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="surface-card p-3 space-y-1 max-h-[38rem] overflow-y-auto min-w-0">
              {normalizedRefQuery ? (
                <>
                  <div className="px-2 py-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Kết quả tìm trên toàn bộ 542 bài ({globalRefMatches.length} bài khớp)
                  </div>
                  {globalRefMatches.length === 0 ? (
                    <div className="p-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      Không tìm thấy bài tham khảo khớp từ khóa &ldquo;{refQuery}&rdquo;.
                    </div>
                  ) : (
                    globalRefMatches.map((entry) => {
                      const active = selectedRefLesson?.id === entry.id;
                      const chunkShort = entry.chunkFile.split('/').pop() ?? entry.chunkFile;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => void handleSelectGlobalRefHit(entry)}
                          className="w-full text-left rounded p-2 text-xs transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                            color: active ? 'var(--accent)' : 'var(--text-primary)',
                            borderLeft: active ? '3px solid var(--accent)' : '3px solid transparent',
                          }}
                        >
                          <div className="font-semibold">{entry.title}</div>
                          <div style={{ color: 'var(--text-muted)' }}>
                            {chunkShort} · {entry.translationStatus} · {entry.reviewStatus}
                          </div>
                        </button>
                      );
                    })
                  )}
                </>
              ) : (
                loadedChunkLessons.map((item) => {
                  const active = selectedRefLesson?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedRefLesson(item)}
                      className="w-full text-left rounded p-2 text-xs transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                        color: active ? 'var(--accent)' : 'var(--text-primary)',
                        borderLeft: active ? '3px solid var(--accent)' : '3px solid transparent',
                      }}
                    >
                      <div className="font-semibold">{item.title}</div>
                      <div style={{ color: 'var(--text-muted)' }}>
                        {item.translationStatus} · {item.reviewStatus ?? 'UNREVIEWED_IMPORT'} ·{' '}
                        {item.license ?? 'MIT'}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="surface-card p-6 lg:col-span-2 space-y-4 min-w-0">
              {selectedRefLesson ? (
                <>
                  <div className="border-b pb-3 space-y-1.5" style={{ borderColor: 'var(--border-hairline)' }}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-block rounded border px-2 py-0.5 text-[11px] font-mono"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {selectedRefLesson.translationStatus} ·{' '}
                        {selectedRefLesson.reviewStatus ?? 'UNREVIEWED_IMPORT'} · 0 HUMAN_REVIEWED
                      </span>
                      <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                        {sectionsToRender.length} mục nội dung đầy đủ (không cắt bớt)
                      </span>
                    </div>
                    <h2 lang="en" className="text-lg font-semibold m-0">{selectedRefLesson.title}</h2>
                    <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      {selectedRefLesson.originalPath} · {selectedRefLesson.license ?? 'MIT'}
                    </div>
                  </div>
                  <div lang="en" className="space-y-4">
                    {sectionsToRender.map((sec, idx) => (
                      <div key={idx} className="space-y-1">
                        {sec.heading && <h3 className="text-sm font-semibold m-0">{sec.heading}</h3>}
                        {sec.body && <MarkdownLesson content={sec.body} />}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Chọn một bài ở danh sách bên trái hoặc gõ từ khóa vào ô tìm kiếm để đọc toàn bộ nội dung tham khảo tiếng Anh gốc.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
