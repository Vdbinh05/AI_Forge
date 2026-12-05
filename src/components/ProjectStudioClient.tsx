'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Code2,
  Cpu,
  FileText,
  FolderTree,
  GitBranch,
  Layers,
  Lock,
  Unlock,
} from 'lucide-react';
import type { Project, ProjectMilestoneProgress } from '@/types/domain';
import type { ProjectStudioSpec } from '@/lib/content/serverContent';
import { db, ensureInitializedStorage, recordProjectReferenceReveal } from '@/lib/storage/db';
import { verifyLocalProjectReceipt } from '@/lib/code-runner/localReceipt';
import { RuntimeNotice } from '@/components/RuntimeNotice';
import { MarkdownLesson } from '@/components/MarkdownLesson';

type StudioTab = 'overview' | 'milestones' | 'code' | 'docs';

const HIDDEN_STUDIO_KEYS = new Set(['projectId', 'isEstimate']);

const STUDIO_FIELD_LABELS_VI: Record<string, string> = {
  targetMachineVi: 'Máy mục tiêu',
  targetHardware: 'Phần cứng mục tiêu',
  estimatedVramGb: 'VRAM ước tính',
  estimatedRamGb: 'RAM ước tính',
  recommendedSettings: 'Thiết lập khuyến nghị',
  fallbacks: 'Phương án dự phòng',
  cpuFallbackVi: 'Dự phòng CPU',
  notebookOrWsl2OptionVi: 'Tùy chọn Colab / WSL2',
  disclaimerVi: 'Lưu ý ước lượng',
  titleVi: 'Nguồn dữ liệu',
  license: 'Giấy phép',
  syntheticFallbackVi: 'Phương án tổng hợp (fallback)',
  notesVi: 'Ghi chú dữ liệu',
  os: 'Hệ điều hành',
  cpu: 'CPU',
  gpu: 'GPU',
  gpuRequired: 'Bắt buộc GPU',
  paidApiRequired: 'Cần API trả phí',
  systemRamGb: 'RAM hệ thống (GB)',
  python: 'Python',
  faissVariant: 'Biến thể FAISS',
  wsl2DockerRequirement: 'Yêu cầu WSL2 / Docker',
  backbones: 'Kiến trúc mẫu',
  imageSize: 'Kích thước ảnh',
  batchSizeEstimate: 'Batch size ước tính',
  ampPrecision: 'Độ chính xác AMP',
  dataLoaderNumWorkers: 'Số worker DataLoader',
  estimatedPeakVramGb: 'VRAM đỉnh ước tính',
  embeddingExtraction: 'Trích xuất embedding',
  vectorStorageEstimate: 'Dung lượng vector ước tính',
  milvusNote: 'Ghi chú Milvus',
  retrievalBaseline: 'Baseline truy xuất',
  optionalDenseEmbedding: 'Embedding dày (tùy chọn)',
  dockerNote: 'Ghi chú Docker',
  vramSavingTechniques: 'Kỹ thuật tiết kiệm VRAM',
  cpuLocalVi: 'Chạy CPU cục bộ',
  colabOptionVi: 'Tùy chọn Google Colab',
  notebookOptionVi: 'Tùy chọn Notebook GPU',
  zeroExternalDepsVi: 'Thuần thư viện chuẩn',
};

function formatStudioValue(v: unknown): string {
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (Array.isArray(v)) return v.map((x) => formatStudioValue(x)).join(', ');
  return String(v);
}

function humanizeStudioKey(key: string): string {
  return STUDIO_FIELD_LABELS_VI[key] ?? key.replace(/Vi$/, '').replace(/([A-Z])/g, ' $1').trim();
}

function toDisplayLines(val: string | string[] | Record<string, unknown> | undefined): string[] {
  if (!val) return [];
  if (typeof val === 'string') return [val];
  if (Array.isArray(val)) return val.map((v) => String(v));
  const lines: string[] = [];
  for (const [k, v] of Object.entries(val)) {
    if (HIDDEN_STUDIO_KEYS.has(k) || v === undefined || v === null) continue;
    const label = humanizeStudioKey(k);
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      lines.push(`**${label}**: ${formatStudioValue(v)}`);
    } else if (Array.isArray(v)) {
      lines.push(`**${label}**: ${formatStudioValue(v)}`);
    } else if (v && typeof v === 'object') {
      const inner = Object.entries(v as Record<string, unknown>)
        .filter(([sk]) => !HIDDEN_STUDIO_KEYS.has(sk))
        .map(([sk, sv]) => `${humanizeStudioKey(sk)}: ${formatStudioValue(sv)}`)
        .join(' · ');
      if (inner) lines.push(`**${label}**: ${inner}`);
    }
  }
  return lines;
}

export function ProjectStudioClient({
  projectId,
  graphProject,
  studio,
}: {
  projectId: string;
  graphProject?: Project;
  studio: ProjectStudioSpec | null;
}) {
  const [tab, setTab] = useState<StudioTab>('overview');
  const [completed, setCompleted] = useState(false);
  const [milestoneMap, setMilestoneMap] = useState<Record<string, boolean>>({});
  const [verificationLog, setVerificationLog] = useState('');
  const [completionError, setCompletionError] = useState('');
  const [refUnlocked, setRefUnlocked] = useState(false);
  const confirmRefDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async () => {
      const [found, msList, revealRecord] = await Promise.all([
        db.completedProjects.get(projectId),
        db.projectMilestones.where('projectId').equals(projectId).toArray(),
        db.projectReveals.get(projectId),
      ]);
      if (!active) return;
      setCompleted(Boolean(found));
      if (found?.notesVi) setVerificationLog(found.notesVi);
      if (revealRecord) setRefUnlocked(true);
      const map: Record<string, boolean> = {};
      for (const m of msList) {
        if (m.completed) map[m.milestoneId] = true;
      }
      setMilestoneMap(map);
    });
    return () => {
      active = false;
    };
  }, [projectId]);

  if (!graphProject && !studio) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Không tìm thấy dự án: {projectId}</h1>
        <Link href="/projects" className="btn-secondary no-underline">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại danh sách dự án</span>
        </Link>
      </div>
    );
  }

  const titleVi = studio?.titleVi ?? graphProject?.titleVi ?? projectId;
  const runtime = studio?.executionRuntime ?? graphProject?.executionRuntime ?? 'LOCAL_PYTHON_CPU';
  const milestones = studio?.milestones ?? graphProject?.milestones ?? [];
  const rubricVi = studio?.rubricVi ?? graphProject?.rubricVi ?? [];
  const doneCount = milestones.filter((m) => Boolean(milestoneMap[m.id])).length;

  const handleToggleComplete = async () => {
    setCompletionError('');
    const next = !completed;
    if (next) {
      if (doneCount < milestones.length) {
        setCompletionError(
          `Cần hoàn thành đủ ${doneCount}/${milestones.length} mốc kiểm chứng trước khi nghiệm thu dự án.`,
        );
        return;
      }
      const receiptCheck = verifyLocalProjectReceipt(verificationLog, projectId);
      if (!receiptCheck.valid) {
        setCompletionError(
          `${receiptCheck.errorVi ?? 'Biên lai kiểm thử unittest không hợp lệ.'} Hãy chạy lệnh: npm run verify:project -- ${projectId} rồi dán dòng AIFORGE-PROJECT-RECEIPT-V1:... vào ô xác nhận.`,
        );
        return;
      }
    }

    setCompleted(next);
    try {
      if (!next) {
        await db.completedProjects.delete(projectId);
      } else {
        await db.completedProjects.put({
          id: projectId,
          completedAt: new Date().toISOString(),
          notesVi: verificationLog.trim(),
        });
      }
    } catch {
      setCompleted(!next);
    }
  };

  const handleToggleMilestone = async (milestoneId: string, nextVal: boolean) => {
    const prevVal = Boolean(milestoneMap[milestoneId]);
    setMilestoneMap((prev) => ({ ...prev, [milestoneId]: nextVal }));
    setCompletionError('');
    const recId = `${projectId}::${milestoneId}`;
    const record: ProjectMilestoneProgress = {
      id: recId,
      projectId,
      milestoneId,
      completed: nextVal,
      completedAt: new Date().toISOString(),
    };
    try {
      await db.projectMilestones.put(record);
    } catch {
      setMilestoneMap((prev) => ({ ...prev, [milestoneId]: prevVal }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/projects"
            className="text-xs font-medium no-underline hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            ← Quay lại Project Studio
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-1 m-0">{titleVi}</h1>
          <div className="text-xs mt-1 font-mono" style={{ color: 'var(--text-muted)' }}>
            {projectId} · {studio?.estMinutes ?? graphProject?.estMinutes ?? 75} phút · Tiến độ mốc:{' '}
            <strong>{doneCount}/{milestones.length}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleComplete}
          className={completed ? 'btn-secondary' : 'btn-primary'}
        >
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{completed ? 'Đã nghiệm thu (Bấm để hủy)' : 'Đánh dấu hoàn thành dự án'}</span>
        </button>
      </div>

      <RuntimeNotice runtime={runtime} />

      {!completed && (
        <section className="surface-subtle p-4 space-y-2 border" style={{ borderColor: 'var(--border-hairline)' }}>
          <label htmlFor={`proj-verify-${projectId}`} className="block text-xs font-semibold">
            Biên lai kiểm thử <code>unittest</code> cục bộ của dự án (chạy{' '}
            <code>{`npm run verify:project -- ${projectId}`}</code> trên PowerShell rồi dán dòng{' '}
            <code>AIFORGE-PROJECT-RECEIPT-V1:...</code>)
          </label>
          <textarea
            id={`proj-verify-${projectId}`}
            rows={2}
            value={verificationLog}
            onChange={(e) => {
              setVerificationLog(e.target.value);
              setCompletionError('');
            }}
            placeholder={`AIFORGE-PROJECT-RECEIPT-V1:${projectId}:...`}
            className="w-full rounded-md border p-2 font-mono text-xs"
            style={{
              backgroundColor: 'var(--bg-code)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
          {refUnlocked && (
            <div className="text-xs font-medium" style={{ color: 'var(--warning)' }}>
              Lưu ý minh bạch: Hồ sơ dự án này đã ghi nhận bạn từng mở khóa Reference Code.
            </div>
          )}
          {completionError && (
            <div role="alert" className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {completionError}
            </div>
          )}
        </section>
      )}

      {/* Project Studio Tabs */}
      <div
        role="tablist"
        aria-label="Các phân khu Project Studio"
        className="flex flex-wrap gap-2 border-b pb-3"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'overview'}
          onClick={() => setTab('overview')}
          className={tab === 'overview' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <Layers size={14} aria-hidden="true" />
          <span>Kiến trúc, Dữ liệu &amp; Phần cứng</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'milestones'}
          onClick={() => setTab('milestones')}
          className={tab === 'milestones' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>Mốc &amp; Rubric ({doneCount}/{milestones.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'code'}
          onClick={() => setTab('code')}
          className={tab === 'code' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <Code2 size={14} aria-hidden="true" />
          <span>Starter vs Reference ({studio?.starterFilesPreview.length ?? 0} file)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'docs'}
          onClick={() => setTab('docs')}
          className={tab === 'docs' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <FileText size={14} aria-hidden="true" />
          <span>Benchmark, README, Git &amp; Phỏng vấn</span>
        </button>
      </div>

      {/* Tab 1: Overview, Architecture, Repo, Dataset, Hardware */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <section className="surface-card p-5 space-y-3 text-sm">
            <h2 className="text-base font-semibold m-0">Bài toán &amp; Động lực</h2>
            <p className="m-0" style={{ color: 'var(--text-secondary)' }}>
              <MarkdownLesson
                inline
                content={studio?.problemStatementVi ?? graphProject?.summaryVi ?? ''}
              />
            </p>
            {studio?.motivationVi && (
              <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                <strong>Ý nghĩa nghề nghiệp:</strong>{' '}
                <MarkdownLesson inline content={studio.motivationVi} />
              </p>
            )}
            {studio?.learningObjectivesVi && studio.learningObjectivesVi.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold m-0 mb-1">Mục tiêu đầu ra:</h3>
                <ul className="m-0 pl-5 space-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {studio.learningObjectivesVi.map((obj, idx) => (
                    <li key={idx}>
                      <MarkdownLesson inline content={obj} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="surface-card p-5 space-y-3">
            <h2 className="text-base font-semibold m-0 flex items-center gap-2">
              <Cpu size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Hồ sơ Phần cứng Windows 11 / RTX 4060 8GB &amp; Dữ liệu</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="surface-subtle p-3.5 space-y-1.5">
                <div className="font-semibold text-sm">Cấu hình chạy &amp; Giới hạn VRAM/RAM</div>
                {studio?.hardwareProfile ? (
                  <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                    {toDisplayLines(studio.hardwareProfile).map((line, i) => (
                      <li key={i}>
                        <MarkdownLesson inline content={line} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0" style={{ color: 'var(--text-secondary)' }}>
                    <MarkdownLesson inline content={graphProject?.hardwareNotesVi ?? ''} />
                  </p>
                )}
              </div>
              <div className="surface-subtle p-3.5 space-y-1.5">
                <div className="font-semibold text-sm">Nguồn dữ liệu &amp; Giấy phép</div>
                <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  {toDisplayLines(studio?.datasetSourceAndLicense).map((line, i) => (
                    <li key={i}>
                      <MarkdownLesson inline content={line} />
                    </li>
                  ))}
                  {!studio?.datasetSourceAndLicense && (
                    <li>Dùng bộ dữ liệu tổng hợp / chuẩn mở được hướng dẫn trong thư mục dự án.</li>
                  )}
                </ul>
              </div>
            </div>
          </section>

          {studio && (
            <section className="surface-card p-5 space-y-4">
              <h2 className="text-base font-semibold m-0 flex items-center gap-2">
                <FolderTree size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <span>Kiến trúc Hệ thống &amp; Cây thư mục</span>
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-semibold m-0 mb-1.5">Sơ đồ luồng dữ liệu / Kiến trúc</h3>
                  <pre
                    className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
                    style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
                  >
                    {studio.architectureMermaidOrText}
                  </pre>
                </div>
                <div>
                  <h3 className="text-xs font-semibold m-0 mb-1.5">Cấu trúc thư mục cục bộ</h3>
                  <pre
                    className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
                    style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
                  >
                    {Array.isArray(studio.repoStructure)
                      ? studio.repoStructure.join('\n')
                      : studio.repoStructure}
                  </pre>
                </div>
              </div>
            </section>
          )}

          {studio?.researchBlueprints && studio.researchBlueprints.length > 0 && (
            <section className="surface-card p-5 space-y-3">
              <h2 className="text-base font-semibold m-0">
                4 Đề án Mở rộng Nghiên cứu Đại học (Research Blueprints)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {studio.researchBlueprints.map((bp, idx) => (
                  <div key={idx} className="surface-subtle p-4 space-y-1.5 text-xs">
                    <div className="font-semibold text-sm">
                      {String(bp.titleVi ?? bp.title ?? `Đề án ${idx + 1}`)}
                    </div>
                    <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                      {Object.entries(bp)
                        .filter(([k]) => k !== 'id' && k !== 'titleVi' && k !== 'title')
                        .map(([k, v]) => (
                          <li key={k}>
                            <strong>{k}:</strong>{' '}
                            <MarkdownLesson
                              inline
                              content={Array.isArray(v) ? v.join(' · ') : String(v)}
                            />
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Tab 2: Persistent Milestones & Rubric */}
      {tab === 'milestones' && (
        <div className="space-y-5">
          <section className="surface-card p-5 space-y-4">
            <h2 className="text-base font-semibold m-0">
              Các mốc thực hiện &amp; Kiểm thử Python (Lưu vào IndexedDB)
            </h2>
            <div className="space-y-3">
              {milestones.map((m) => {
                const checked = Boolean(milestoneMap[m.id]);
                return (
                  <div key={m.id} className="surface-subtle p-3.5 space-y-2 text-sm">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => handleToggleMilestone(m.id, e.target.checked)}
                        className="mt-1"
                      />
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="font-semibold flex flex-wrap items-center gap-2">
                          <span>{m.titleVi}</span>
                          {checked && (
                            <span className="text-[11px] font-mono" style={{ color: 'var(--success)' }}>
                              [ĐÃ XÁC NHẬN]
                            </span>
                          )}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          Sản phẩm cần có: <MarkdownLesson inline content={m.deliverableVi} />
                        </div>
                        <pre
                          className="rounded border p-2 font-mono text-xs overflow-x-auto m-0"
                          style={{
                            backgroundColor: 'var(--bg-code)',
                            borderColor: 'var(--border-hairline)',
                          }}
                        >
                          {m.verificationCommand}
                        </pre>
                      </div>
                    </label>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface-card p-5 space-y-2">
            <h2 className="text-base font-semibold m-0">Tiêu chí tự nghiệm thu (Rubric)</h2>
            <ul className="m-0 pl-5 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {rubricVi.map((r, i) => (
                <li key={i}>
                  <MarkdownLesson inline content={r} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Tab 3: Starter Code vs Gated Reference Code */}
      {tab === 'code' && (
        <div className="space-y-5">
          <section className="surface-card p-5 space-y-4">
            <h2 className="text-base font-semibold m-0">
              1. Khung mã nguồn Starter (Tự hoàn thiện các mục TODO)
            </h2>
            {!studio || studio.starterFilesPreview.length === 0 ? (
              <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                Chưa có bản xem trước starter file. Mở thư mục <code>projects/</code> cục bộ để làm việc.
              </p>
            ) : (
              <div className="space-y-4">
                {studio.starterFilesPreview.map((file) => (
                  <div key={file.path} className="surface-subtle p-4 space-y-2">
                    <div className="text-xs font-mono font-semibold">{file.path}</div>
                    {file.todosVi && file.todosVi.length > 0 && (
                      <ul className="m-0 pl-4 text-xs space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {file.todosVi.map((t, i) => (
                          <li key={i}>
                            <MarkdownLesson inline content={t} />
                          </li>
                        ))}
                      </ul>
                    )}
                    <pre
                      className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
                      style={{
                        backgroundColor: 'var(--bg-code)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {file.code}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="surface-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold m-0 flex items-center gap-2">
                {refUnlocked ? (
                  <Unlock size={16} style={{ color: 'var(--warning)' }} aria-hidden="true" />
                ) : (
                  <Lock size={16} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                )}
                <span>2. Mã đối chiếu Reference (Khóa chống lệ thuộc AI)</span>
              </h2>
              {!refUnlocked && (
                <button
                  type="button"
                  className="btn-danger text-xs"
                  onClick={() => confirmRefDialog.current?.showModal()}
                >
                  Mở khóa xem Reference Code
                </button>
              )}
            </div>

            {!refUnlocked ? (
              <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                Chỉ xem mã đối chiếu sau khi bạn đã tự hoàn thiện các hàm TODO trong{' '}
                <code>starter/</code> và chạy bộ test <code>unittest</code> để tự kiểm chứng.
              </p>
            ) : (
              <div className="space-y-4">
                {(studio?.referenceFilesPreview ?? []).map((file) => (
                  <div key={file.path} className="surface-subtle p-4 space-y-2">
                    <div className="text-xs font-mono font-semibold">{file.path}</div>
                    <pre
                      className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
                      style={{
                        backgroundColor: 'var(--bg-code)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {file.code}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 4: Debugging, Evaluation, Benchmark Template, README, Git, Interviews */}
      {tab === 'docs' && studio && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="surface-card p-5 space-y-2 text-xs">
              <h2 className="text-base font-semibold m-0">Hướng dẫn Gỡ lỗi Thực tế</h2>
              <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                {toDisplayLines(studio.debuggingGuideVi).map((l, i) => (
                  <li key={i}>
                    <MarkdownLesson inline content={l} />
                  </li>
                ))}
              </ul>
            </section>
            <section className="surface-card p-5 space-y-2 text-xs">
              <h2 className="text-base font-semibold m-0">Bộ Thước đo Đánh giá</h2>
              <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                {toDisplayLines(studio.evaluationMetricsVi).map((l, i) => (
                  <li key={i}>
                    <MarkdownLesson inline content={l} />
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="surface-card p-5 space-y-2">
            <h2 className="text-base font-semibold m-0">
              Mẫu Benchmark JSON (Chỉ điền số đo thật sau khi tự chạy trên máy)
            </h2>
            <pre
              className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
              style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
            >
              {typeof studio.benchmarkTemplateJson === 'string'
                ? studio.benchmarkTemplateJson
                : JSON.stringify(studio.benchmarkTemplateJson, null, 2)}
            </pre>
          </section>

          <section className="surface-card p-5 space-y-2">
            <h2 className="text-base font-semibold m-0">Mẫu README Dự án</h2>
            <pre
              className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
              style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
            >
              {studio.readmeTemplateMd}
            </pre>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="surface-card p-5 space-y-2 text-xs">
              <h2 className="text-base font-semibold m-0 flex items-center gap-1.5">
                <GitBranch size={15} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <span>Quy trình Git &amp; Thử thách Mở rộng</span>
              </h2>
              <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                {toDisplayLines(studio.gitWorkflowVi).map((l, i) => (
                  <li key={i}>
                    <MarkdownLesson inline content={l} />
                  </li>
                ))}
              </ul>
              <h3 className="text-xs font-semibold pt-2 m-0">Thử thách nâng cao:</h3>
              <ul className="m-0 pl-4 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                {studio.extensionChallengesVi.map((c, i) => (
                  <li key={i}>
                    <MarkdownLesson inline content={c} />
                  </li>
                ))}
              </ul>
            </section>

            <section className="surface-card p-5 space-y-2 text-xs">
              <h2 className="text-base font-semibold m-0">Câu hỏi Bảo vệ Dự án khi Phỏng vấn</h2>
              <ul className="m-0 pl-4 space-y-2.5" style={{ color: 'var(--text-secondary)' }}>
                {studio.interviewQuestionsVi.map((iq, i) => {
                  const text =
                    typeof iq === 'string'
                      ? iq
                      : `${iq.questionVi ?? iq.promptVi ?? ''}${iq.keyPointsVi && iq.keyPointsVi.length > 0 ? ` — Ý chính: ${iq.keyPointsVi.join('; ')}` : ''}${iq.rubricVi ? ` — *Rubric:* ${iq.rubricVi}` : ''}`;
                  return (
                    <li key={i}>
                      <MarkdownLesson inline content={text} />
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* Confirmation dialog gating Reference code reveal */}
      <dialog
        ref={confirmRefDialog}
        aria-labelledby={`ref-dialog-title-${projectId}`}
        className="rounded-lg border p-5 max-w-md shadow-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-semibold text-base" style={{ color: 'var(--warning)' }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <h3 id={`ref-dialog-title-${projectId}`} className="m-0 text-base">
              Xác nhận trước khi xem Reference Code
            </h3>
          </div>
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            Bạn đã tự đọc đề bài, tự viết code cho các mục <code>TODO</code> trong thư mục{' '}
            <code>starter/</code> và tự chạy bộ test <code>unittest</code> trước khi mở bài giải
            tham chiếu chưa? Việc chép nguyên mẫu sẽ làm mất cơ hội rèn khả năng bảo vệ code.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="btn-secondary text-xs"
              onClick={() => confirmRefDialog.current?.close()}
            >
              Hủy, quay lại tự code
            </button>
            <button
              type="button"
              className="btn-danger text-xs"
              onClick={() => {
                setRefUnlocked(true);
                void recordProjectReferenceReveal(projectId).catch(() => {});
                confirmRefDialog.current?.close();
              }}
            >
              Tôi đã tự thử, mở Reference
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
