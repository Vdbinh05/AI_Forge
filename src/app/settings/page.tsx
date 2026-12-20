'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, RotateCcw, Upload } from 'lucide-react';
import type { LearningPath, UserProfile } from '@/types/domain';
import { CAREER_TARGETS } from '@/lib/content/curriculum';
import { CAREER_TARGET_VI } from '@/lib/content/careerTranslations';
import {
  db,
  ensureInitializedStorage,
  formatStorageQuotaErrorVi,
  isQuotaExceededError,
  resetAllProgress,
  subscribeLiveQueryWhenVisible,
  updateUserProfile,
  type CoherentUserProfilePatch,
} from '@/lib/storage/db';
import {
  exportBackupBundle,
  importBackupBundle,
  isNewerLocalProgressError,
} from '@/lib/storage/backup';
import {
  MAX_WEEKLY_BUDGET_MINUTES,
  MIN_WEEKLY_BUDGET_MINUTES,
  previewProfilePathTransition,
  resolveActiveLearningPath,
} from '@/lib/scheduling/planner';
import { applyThemeChoice, type ThemeChoice } from '@/components/AppShell';
import {
  LEARNING_PATH_META_VI,
  buildCoherentCareerUpdate,
  buildCoherentPathUpdate,
} from '@/components/adaptiveScheduleUi';

type SettingsDirtyField = 'name' | 'budget' | 'path' | 'career' | 'extensions' | 'theme';

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState('');
  const [weeklyBudget, setWeeklyBudget] = useState(420);
  const [careerTargetId, setCareerTargetId] = useState('career-fpt-ai-intern');
  const [loadedCareerTargetId, setLoadedCareerTargetId] = useState('career-fpt-ai-intern');
  const [rememberedAiCareerId, setRememberedAiCareerId] = useState<string | undefined>(undefined);
  const [explicitLearningPath, setExplicitLearningPath] = useState<LearningPath | undefined>(
    undefined,
  );
  const [loadedEffectivePath, setLoadedEffectivePath] = useState<LearningPath>('AI_ENGINEER');
  const [includeOptionalExtensions, setIncludeOptionalExtensions] = useState<boolean | undefined>(
    undefined,
  );
  const [themePref, setThemePref] = useState<'system' | 'light' | 'dark'>('system');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingOverrideJson, setPendingOverrideJson] = useState<string | null>(null);

  const dirtyFieldsRef = useRef<Set<SettingsDirtyField>>(new Set());
  const resetDialogRef = useRef<HTMLDialogElement>(null);
  const overrideImportDialogRef = useRef<HTMLDialogElement>(null);
  const resetBackdropPointerDownRef = useRef(false);
  const overrideBackdropPointerDownRef = useRef(false);

  const applyLoadedProfile = useCallback((p: UserProfile, forceResetDirty = false) => {
    if (forceResetDirty) {
      dirtyFieldsRef.current.clear();
    }
    const dirty = dirtyFieldsRef.current;
    if (!dirty.has('name')) {
      setDisplayName(p.displayName);
    }
    if (!dirty.has('budget')) {
      setWeeklyBudget(p.weeklyBudgetMinutes);
    }
    if (!dirty.has('path') && !dirty.has('career')) {
      setCareerTargetId(p.activeCareerTargetId);
      // Preserve undefined on legacy profiles (e.g. activeCareerTargetId='career-da-intern' without learningPath)
      setExplicitLearningPath(p.learningPath);
      setRememberedAiCareerId(p.previousAiCareerTargetId);
    }
    setLoadedCareerTargetId(p.activeCareerTargetId);
    setLoadedEffectivePath(
      resolveActiveLearningPath({
        learningPath: p.learningPath,
        activeCareerTargetId: p.activeCareerTargetId,
      }),
    );
    if (!dirty.has('extensions')) {
      setIncludeOptionalExtensions(p.includeOptionalExtensions);
    }
    if (!dirty.has('theme')) {
      setThemePref(p.themePreference);
    }
  }, []);

  const loadProfile = async () => {
    const { profile: p } = await ensureInitializedStorage();
    applyLoadedProfile(p, true);
  };

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(({ profile: initial }) => {
        if (!active) return;
        applyLoadedProfile(initial, false);
        return subscribeLiveQueryWhenVisible(() => db.userProfile.get('learner-primary'), {
          next: (remote) => {
            if (!active || !remote) return;
            applyLoadedProfile(remote, false);
          },
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, [applyLoadedProfile]);

  const effectivePath = resolveActiveLearningPath({
    learningPath: explicitLearningPath,
    activeCareerTargetId: careerTargetId,
  });

  const handleChooseLearningPath = (nextPath: LearningPath) => {
    dirtyFieldsRef.current.add('path');
    dirtyFieldsRef.current.delete('career');
    const coherent = buildCoherentPathUpdate(
      {
        learningPath: explicitLearningPath,
        activeCareerTargetId: careerTargetId,
        previousAiCareerTargetId: rememberedAiCareerId,
      },
      nextPath,
    );
    setExplicitLearningPath(coherent.learningPath);
    setCareerTargetId(coherent.activeCareerTargetId);
    if (coherent.previousAiCareerTargetId) {
      setRememberedAiCareerId(coherent.previousAiCareerTargetId);
    }
  };

  const handleChooseCareerTarget = (nextCareerId: string) => {
    dirtyFieldsRef.current.add('career');
    dirtyFieldsRef.current.add('path');
    const coherent = buildCoherentCareerUpdate(
      { learningPath: explicitLearningPath, activeCareerTargetId: careerTargetId },
      nextCareerId,
    );
    setExplicitLearningPath(coherent.learningPath);
    setCareerTargetId(coherent.activeCareerTargetId);
    if (nextCareerId !== 'career-da-intern') {
      setRememberedAiCareerId(nextCareerId);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const clampedBudget = Math.min(
      MAX_WEEKLY_BUDGET_MINUTES,
      Math.max(MIN_WEEKLY_BUDGET_MINUTES, Math.round(weeklyBudget)),
    );
    const dirty = dirtyFieldsRef.current;
    const patch: CoherentUserProfilePatch = {};
    if (dirty.has('name')) {
      patch.displayName = displayName.trim();
    }
    if (dirty.has('budget')) {
      patch.weeklyBudgetMinutes = clampedBudget;
    }
    if (dirty.has('career')) {
      patch.activeCareerTargetId = careerTargetId;
      if (explicitLearningPath !== undefined) {
        patch.learningPath = explicitLearningPath;
      }
    } else if (dirty.has('path') && explicitLearningPath !== undefined) {
      patch.learningPath = explicitLearningPath;
    }
    if (dirty.has('extensions') && includeOptionalExtensions !== undefined) {
      patch.includeOptionalExtensions = includeOptionalExtensions;
    }
    if (dirty.has('theme')) {
      patch.themePreference = themePref;
    }

    try {
      const prevPath = loadedEffectivePath;
      const saved = await updateUserProfile(patch);
      applyLoadedProfile(saved, true);
      const resolvedNext = resolveActiveLearningPath(saved);
      const mappedTheme: ThemeChoice =
        saved.themePreference === 'system' ? 'light dark' : saved.themePreference;
      applyThemeChoice(mappedTheme);
      if (resolvedNext !== prevPath) {
        setStatusMsg(LEARNING_PATH_META_VI[resolvedNext].switchNoticeVi);
      } else {
        setStatusMsg('Đã lưu cài đặt hồ sơ học tập.');
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setErrorMsg(formatStorageQuotaErrorVi('lưu cài đặt hồ sơ'));
      } else {
        setErrorMsg('Chưa lưu được cài đặt. Hãy thử lại.');
      }
    }
  };

  const handleExportJson = async () => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const bundle = await exportBackupBundle();
      const jsonText = JSON.stringify(bundle, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ai-forge-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatusMsg('Đã xuất bản sao lưu JSON đầy đủ (schemaVersion = 1).');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi xuất sao lưu.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setStatusMsg('');
    setPendingOverrideJson(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Tệp sao lưu vượt quá giới hạn tối đa 10 MB.');
      }
      const rawText = await file.text();
      await importBackupBundle(rawText, { protectNewerLocalProgress: true });
      await loadProfile();
      setStatusMsg('Đã khôi phục toàn bộ tiến độ từ tệp JSON hợp lệ.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không thể nhập tệp sao lưu JSON.';
      setErrorMsg(message);
      if (isNewerLocalProgressError(err) || (err instanceof Error && /mới hơn bản sao lưu/i.test(err.message))) {
        try {
          const rawText = await file.text();
          setPendingOverrideJson(rawText);
          overrideImportDialogRef.current?.showModal();
        } catch {
          // errorMsg is already displayed cleanly
        }
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmForceOverrideImport = async () => {
    if (!pendingOverrideJson) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      await importBackupBundle(pendingOverrideJson, { protectNewerLocalProgress: false });
      await loadProfile();
      setPendingOverrideJson(null);
      overrideImportDialogRef.current?.close();
      setStatusMsg('Đã xác nhận ghi đè và khôi phục toàn bộ tiến độ từ tệp sao lưu JSON.');
    } catch (err) {
      overrideImportDialogRef.current?.close();
      setPendingOverrideJson(null);
      setErrorMsg(err instanceof Error ? err.message : 'Không thể nhập tệp sao lưu JSON.');
    }
  };

  const handleCancelOverrideImport = () => {
    setPendingOverrideJson(null);
    overrideImportDialogRef.current?.close();
  };

  const handleConfirmReset = async () => {
    await resetAllProgress();
    await loadProfile();
    resetDialogRef.current?.close();
    setErrorMsg('');
    setStatusMsg('Đã đặt lại toàn bộ dữ liệu học tập về trạng thái ban đầu.');
  };

  const transitionPreview = previewProfilePathTransition(
    { learningPath: loadedEffectivePath, activeCareerTargetId: loadedCareerTargetId },
    { learningPath: effectivePath, activeCareerTargetId: careerTargetId },
  );
  const pendingPathSwitch = transitionPreview.scheduleWillChange;

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="study-page-heading">
        <div>
          <h1>Cài đặt, Sao lưu JSON &amp; Quản lý Dữ liệu Cục bộ</h1>
          <p>
            Toàn bộ dữ liệu nằm trong IndexedDB trên trình duyệt của bạn. Tách biệt tùy chọn học tập hằng ngày với khu vực sao lưu và đặt lại dữ liệu.
          </p>
        </div>
      </header>

      {statusMsg && (
        <div
          role="status"
          className="rounded-md border p-3 text-sm"
          style={{
            backgroundColor: 'var(--success-soft)',
            borderColor: 'var(--success)',
          }}
        >
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border p-3 text-sm space-y-2"
          style={{
            backgroundColor: 'var(--danger-soft)',
            borderColor: 'var(--danger)',
          }}
        >
          <div>{errorMsg}</div>
          {pendingOverrideJson && (
            <div>
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => overrideImportDialogRef.current?.showModal()}
              >
                Mở hộp thoại xác nhận ghi đè bản sao lưu cũ hơn
              </button>
            </div>
          )}
        </div>
      )}

      {/* Group 1: Learning Preferences */}
      <form onSubmit={handleSaveProfile} className="surface-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold m-0">1. Lộ trình học, Quỹ thời gian &amp; Giao diện</h2>
          <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
            Chọn hướng học Kỹ sư AI hoặc Chuyên viên Phân tích Dữ liệu (dùng chung nền tảng Python/Pandas/SQLite, không làm mất tiến độ nhánh kia) và điều chỉnh quỹ thời gian 60–420 phút/tuần.
          </p>
        </div>

        {/* Learning Path Selector */}
        <fieldset className="space-y-2.5 m-0 p-0 border-0">
          <legend className="text-xs font-medium mb-1.5">
            Hướng lộ trình học tập chính (đồng bộ trực tiếp với Lộ trình &amp; Trung tâm Nghề nghiệp)
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(['AI_ENGINEER', 'DATA_ANALYST'] as const).map((pathKey) => {
              const selected = effectivePath === pathKey;
              const meta = LEARNING_PATH_META_VI[pathKey];
              return (
                <label
                  key={pathKey}
                  className="flex items-start gap-2.5 rounded-md border p-3.5 cursor-pointer text-sm"
                  style={{
                    borderColor: selected ? 'var(--accent)' : 'var(--border-strong)',
                    backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  }}
                >
                  <input
                    type="radio"
                    name="profile-learning-path"
                    value={pathKey}
                    checked={selected}
                    onChange={() => handleChooseLearningPath(pathKey)}
                    className="mt-1"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold flex flex-wrap items-center gap-1.5">
                      <span>{meta.titleVi}</span>
                      <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                        ({pathKey})
                      </span>
                    </div>
                    <div className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {meta.summaryVi}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        {pendingPathSwitch && (
          <div
            role="note"
            className="rounded-md border p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--warning-soft)',
              borderColor: 'var(--warning)',
              color: 'var(--text-primary)',
            }}
          >
            <strong>Thông báo đổi lịch học:</strong> Khi bấm <strong>Lưu cài đặt</strong>, lịch học thích ứng sẽ chuyển sang nhánh{' '}
            <strong>{LEARNING_PATH_META_VI[effectivePath].titleVi}</strong>. Mọi bài học, bài tập và dự án đã làm ở cả hai nhánh đều được bảo toàn 100%.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium mb-1">
              Tên hiển thị trên Bàn học
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => {
                dirtyFieldsRef.current.add('name');
                setDisplayName(e.target.value);
              }}
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label htmlFor="profile-budget" className="block text-xs font-medium mb-1">
              Ngân sách mỗi tuần (tối đa 420 phút)
            </label>
            <input
              id="profile-budget"
              type="number"
              min={MIN_WEEKLY_BUDGET_MINUTES}
              max={MAX_WEEKLY_BUDGET_MINUTES}
              value={weeklyBudget}
              onChange={(e) => {
                dirtyFieldsRef.current.add('budget');
                setWeeklyBudget(Number(e.target.value));
              }}
              className="w-full rounded-md border px-3 py-2 text-sm font-mono tabular-nums"
              style={{
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label htmlFor="profile-career" className="block text-xs font-medium mb-1">
              Mục tiêu thực tập / nghề nghiệp ưu tiên
            </label>
            <select
              id="profile-career"
              value={careerTargetId}
              onChange={(e) => handleChooseCareerTarget(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {CAREER_TARGETS.map((t) => {
                const vi = CAREER_TARGET_VI[t.id];
                return (
                  <option key={t.id} value={t.id}>
                    {vi ? `${vi.targetLabelVi}: ${vi.roleTitleVi}` : `${t.target_code}: ${t.role_title}`}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="profile-theme" className="block text-xs font-medium mb-1">
              Chế độ màu sắc
            </label>
            <select
              id="profile-theme"
              value={themePref}
              onChange={(e) => {
                dirtyFieldsRef.current.add('theme');
                setThemePref(e.target.value as 'system' | 'light' | 'dark');
              }}
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="system">Theo hệ thống Windows 11</option>
              <option value="light">Nền giấy sáng (Light)</option>
              <option value="dark">Nền than tối (Dark)</option>
            </select>
          </div>
        </div>

        {/* Optional AI Extensions toggle */}
        <label className="flex items-start gap-2.5 rounded-md border p-3 text-xs cursor-pointer surface-subtle" style={{ borderColor: 'var(--border-hairline)' }}>
          <input
            id="profile-optional-extensions"
            type="checkbox"
            checked={Boolean(includeOptionalExtensions)}
            onChange={(e) => {
              dirtyFieldsRef.current.add('extensions');
              setIncludeOptionalExtensions(e.target.checked);
            }}
            className="mt-0.5"
          />
          <span style={{ color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>
              Xếp thêm học phần AI mở rộng tự chọn vào lịch Kỹ sư AI
            </strong>{' '}
            (<code>lesson-p08-09</code> Bounded Agents &amp; Guardrails, <code>lesson-p08-10</code> LLMOps &amp; Eval Harness — mặc định tắt để giữ lịch chuẩn tinh gọn, vẫn có thể mở học tự do trong Kho bài học).
          </span>
        </label>

        <button type="submit" className="btn-primary">
          Lưu cài đặt
        </button>
      </form>

      {/* Group 2: Export / Import Local Backup */}
      <section className="surface-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold m-0">2. Sao lưu &amp; Khôi phục dữ liệu (JSON)</h2>
          <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
            Xuất tệp JSON định kỳ để lưu trữ an toàn tiến độ bài học, bài tập, cờ gợi ý L6, lịch SM-2, ghi chú và biên lai dự án. Hệ thống tự động chặn ghi đè nhầm khi tiến độ trên máy mới hơn tệp sao lưu.
          </p>
        </div>

        <div
          className="rounded-md border p-3 text-xs leading-relaxed surface-subtle"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>Lưu ý phạm vi lưu trữ cục bộ (Local-first):</strong>{' '}
          IndexedDB gắn chặt với từng cặp <code>(origin + hồ sơ trình duyệt)</code>, <strong>không</strong> có tài khoản đám mây đồng bộ tự động và chưa cài sẵn PWA ngoại tuyến cho trang chưa từng mở. Khi đổi cổng localhost, đổi tên miền web, đổi trình duyệt/máy tính hoặc dọn dữ liệu trình duyệt, hãy dùng <strong>Xuất bản sao lưu JSON → Nhập JSON sao lưu</strong> bên dưới.
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleExportJson} className="btn-secondary">
            <Download size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Xuất bản sao lưu JSON</span>
          </button>

          <label className="btn-secondary cursor-pointer">
            <Upload size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Nhập JSON sao lưu (&lt;= 10 MB)</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="sr-only"
            />
          </label>
        </div>

        <dialog
          ref={overrideImportDialogRef}
          aria-label="Xác nhận ghi đè tiến độ mới hơn bằng bản sao lưu cũ"
          onPointerDown={(e) => {
            overrideBackdropPointerDownRef.current = e.target === overrideImportDialogRef.current;
          }}
          onClick={(e) => {
            if (
              overrideBackdropPointerDownRef.current &&
              e.target === overrideImportDialogRef.current
            ) {
              handleCancelOverrideImport();
            }
            overrideBackdropPointerDownRef.current = false;
          }}
        >
          <div className="p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={20}
                strokeWidth={1.75}
                className="shrink-0 mt-0.5"
                style={{ color: 'var(--warning)' }}
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="text-base font-semibold m-0">
                  Tiến độ trên máy mới hơn tệp sao lưu đang nhập
                </h3>
                <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                  Cơ chế bảo vệ dữ liệu đã tạm chặn thao tác nhập để tránh mất bài làm mới hơn trên trình duyệt hiện tại. Bạn nên xuất một bản sao lưu hiện tại trước khi ghi đè.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                autoFocus
                className="btn-secondary"
                onClick={handleCancelOverrideImport}
              >
                Hủy, giữ tiến độ hiện tại
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleConfirmForceOverrideImport}
              >
                Xác nhận ghi đè bằng bản sao lưu này
              </button>
            </div>
          </div>
        </dialog>
      </section>

      {/* Group 3: Separated Destructive Reset Zone with Safe-Cancel autofocus <dialog> */}
      <section
        className="surface-card p-6 space-y-3"
        style={{ borderColor: 'var(--danger)' }}
      >
        <h2 className="text-base font-semibold m-0" style={{ color: 'var(--danger)' }}>
          3. Khu vực nguy hiểm — Đặt lại dữ liệu học tập
        </h2>
        <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Thao tác này xóa toàn bộ tiến độ bài học, lịch sử nộp code, kết quả chẩn đoán, lịch ôn tập SM-2 và ghi chú cá nhân trong trình duyệt hiện tại. Hãy xuất bản sao lưu JSON ở mục 2 trước khi thực hiện.
        </p>
        <button
          type="button"
          className="btn-danger"
          onClick={() => resetDialogRef.current?.showModal()}
        >
          <RotateCcw size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>Xóa toàn bộ tiến độ</span>
        </button>

        <dialog
          ref={resetDialogRef}
          aria-label="Xác nhận đặt lại toàn bộ dữ liệu"
          onPointerDown={(e) => {
            resetBackdropPointerDownRef.current = e.target === resetDialogRef.current;
          }}
          onClick={(e) => {
            if (resetBackdropPointerDownRef.current && e.target === resetDialogRef.current) {
              resetDialogRef.current?.close();
            }
            resetBackdropPointerDownRef.current = false;
          }}
        >
          <div className="p-5 space-y-4">
            <h3 className="text-base font-semibold m-0">
              Xác nhận xóa toàn bộ dữ liệu cục bộ?
            </h3>
            <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
              Hành động này sẽ đặt lại toàn bộ bảng IndexedDB về trạng thái trống ban đầu và không
              thể hoàn tác trừ khi bạn đã tải tệp sao lưu JSON về máy.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                className="btn-secondary"
                onClick={() => resetDialogRef.current?.close()}
              >
                Hủy bỏ
              </button>
              <button type="button" className="btn-danger" onClick={handleConfirmReset}>
                Đồng ý xóa toàn bộ
              </button>
            </div>
          </div>
        </dialog>
      </section>
    </div>
  );
}
