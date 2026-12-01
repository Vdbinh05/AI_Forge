'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import type { UserProfile } from '@/types/domain';
import { CAREER_TARGETS } from '@/lib/content/curriculum';
import { createDefaultUserProfile, db, ensureInitializedStorage, resetAllProgress } from '@/lib/storage/db';
import { exportBackupBundle, importBackupBundle } from '@/lib/storage/backup';
import {
  MAX_WEEKLY_BUDGET_MINUTES,
  MIN_WEEKLY_BUDGET_MINUTES,
} from '@/lib/scheduling/planner';
import { applyThemeChoice, type ThemeChoice } from '@/components/AppShell';

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState('');
  const [weeklyBudget, setWeeklyBudget] = useState(420);
  const [careerTargetId, setCareerTargetId] = useState('career-fpt-ai-intern');
  const [themePref, setThemePref] = useState<'system' | 'light' | 'dark'>('system');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const resetDialogRef = useRef<HTMLDialogElement>(null);

  const applyLoadedProfile = (p: UserProfile) => {
    setDisplayName(p.displayName);
    setWeeklyBudget(p.weeklyBudgetMinutes);
    setCareerTargetId(p.activeCareerTargetId);
    setThemePref(p.themePreference);
  };

  const loadProfile = async () => {
    const { profile: p } = await ensureInitializedStorage();
    applyLoadedProfile(p);
  };

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(({ profile: p }) => {
      if (!active) return;
      applyLoadedProfile(p);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const clampedBudget = Math.min(
      MAX_WEEKLY_BUDGET_MINUTES,
      Math.max(MIN_WEEKLY_BUDGET_MINUTES, Math.round(weeklyBudget)),
    );
    try {
      await db.transaction('rw', db.userProfile, async () => {
        const current = (await db.userProfile.get('learner-primary')) ?? createDefaultUserProfile();
        await db.userProfile.put({
          ...current,
          displayName: displayName.trim() || current.displayName,
          weeklyBudgetMinutes: clampedBudget,
          activeCareerTargetId: careerTargetId,
          themePreference: themePref,
          updatedAt: new Date().toISOString(),
        });
      });
      const mappedTheme: ThemeChoice = themePref === 'system' ? 'light dark' : themePref;
      applyThemeChoice(mappedTheme);
      setStatusMsg('Đã lưu cài đặt hồ sơ học tập.');
    } catch {
      setErrorMsg('Chưa lưu được cài đặt. Hãy thử lại.');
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
      link.download = `ai-forge-v2-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Tệp sao lưu vượt quá giới hạn tối đa 10 MB.');
      }
      const rawText = await file.text();
      await importBackupBundle(rawText);
      await loadProfile();
      setStatusMsg('Đã khôi phục toàn bộ tiến độ từ tệp JSON hợp lệ.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể nhập tệp sao lưu JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmReset = async () => {
    await resetAllProgress();
    await loadProfile();
    resetDialogRef.current?.close();
    setErrorMsg('');
    setStatusMsg('Đã đặt lại toàn bộ dữ liệu học tập về trạng thái ban đầu.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Cài đặt, Sao lưu JSON & Quản lý Dữ liệu Cục bộ
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Dữ liệu nằm hoàn toàn trên IndexedDB trình duyệt của bạn. Hãy xuất bản sao lưu JSON định
          kỳ để tránh mất dữ liệu khi xóa bộ nhớ trình duyệt.
        </p>
      </div>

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
          className="rounded-md border p-3 text-sm"
          style={{
            backgroundColor: 'var(--danger-soft)',
            borderColor: 'var(--danger)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Learner Profile Form */}
      <form onSubmit={handleSaveProfile} className="surface-card p-5 space-y-4">
        <h2 className="text-base font-semibold m-0">Hồ sơ & Ngân sách thời gian</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium mb-1">
              Tên hiển thị
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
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
              onChange={(e) => setWeeklyBudget(Number(e.target.value))}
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
              Mục tiêu nghề nghiệp ưu tiên
            </label>
            <select
              id="profile-career"
              value={careerTargetId}
              onChange={(e) => setCareerTargetId(e.target.value)}
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {CAREER_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.target_code}: {t.role_title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="profile-theme" className="block text-xs font-medium mb-1">
              Chế độ màu sắc
            </label>
            <select
              id="profile-theme"
              value={themePref}
              onChange={(e) => setThemePref(e.target.value as 'system' | 'light' | 'dark')}
              className="w-full rounded-md border px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="system">Theo hệ thống Windows 11</option>
              <option value="light">Nền sáng (Light)</option>
              <option value="dark">Nền tối (Dark)</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn-primary">
          Lưu cài đặt
        </button>
      </form>

      {/* Export / Import Backup */}
      <section className="surface-card p-5 space-y-4">
        <h2 className="text-base font-semibold m-0">Sao lưu & Khôi phục dữ liệu (JSON)</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleExportJson} className="btn-secondary">
            <Download size={15} aria-hidden="true" />
            <span>Xuất bản sao lưu JSON</span>
          </button>

          <label className="btn-secondary cursor-pointer">
            <Upload size={15} aria-hidden="true" />
            <span>Nhập JSON sao lưu (&lt;= 10 MB)</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="sr-only"
            />
          </label>
        </div>
      </section>

      {/* Danger Zone: Native <dialog> Reset */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold m-0" style={{ color: 'var(--danger)' }}>
          Đặt lại dữ liệu học tập
        </h2>
        <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
          Xóa toàn bộ tiến độ bài học, bài tập code, kết quả chẩn đoán, lịch ôn tập và ghi chú.
          Nên xuất JSON sao lưu trước khi thực hiện.
        </p>
        <button
          type="button"
          className="btn-danger"
          onClick={() => resetDialogRef.current?.showModal()}
        >
          <RotateCcw size={15} aria-hidden="true" />
          <span>Xóa toàn bộ tiến độ</span>
        </button>

        <dialog
          ref={resetDialogRef}
          aria-label="Xác nhận đặt lại toàn bộ dữ liệu"
          onClick={(e) => {
            if (e.target === resetDialogRef.current) {
              resetDialogRef.current?.close();
            }
          }}
        >
          <div className="p-5 space-y-4">
            <h3 className="text-base font-semibold m-0">
              Xác nhận xóa toàn bộ dữ liệu cục bộ?
            </h3>
            <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
              Hành động này sẽ đặt lại toàn bộ bảng IndexedDB về trạng thái trống ban đầu và không
              thể hoàn tác trừ khi bạn có tệp sao lưu JSON.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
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
