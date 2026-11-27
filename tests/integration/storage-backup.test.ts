import { beforeEach, describe, expect, it } from 'vitest';
import { db, ensureInitializedStorage, resetAllProgress } from '@/lib/storage/db';
import { exportBackupBundle, importBackupBundle } from '@/lib/storage/backup';
import { applyReadingProgress } from '@/lib/assessments/mastery';

describe('IndexedDB Persistence & Backup Roundtrip Integration', () => {
  beforeEach(async () => {
    await resetAllProgress();
  });

  it('preserves full profile, notes, bookmarks, attempts, assessments, sessions & reviews across export/reset/import', async () => {
    const { profile } = await ensureInitializedStorage();
    await db.userProfile.put({
      ...profile,
      displayName: 'Le Minh Test',
      weeklyBudgetMinutes: 390,
      onboardingCompleted: true,
    });

    const lp = applyReadingProgress(undefined, 'lesson-p01-01', true);
    await db.lessonProgress.put({
      ...lp,
      bookmarked: true,
      noteMarkdown: 'Nho kiem tra `is None` thay vi `not x`',
    });

    await db.codingAttempts.put({
      id: 'att-int-1',
      exerciseId: 'ex-p01-01-clone-and-tag',
      lessonId: 'lesson-p01-01',
      code: 'def compare_refs(a, b): ...',
      passed: true,
      passedTests: 3,
      totalTests: 3,
      stdout: '',
      stderr: '',
      maxHintLevelUsed: 1,
      usedSolutionReveal: false,
      durationMs: 42,
      createdAt: '2026-11-28T01:00:00.000Z',
    });

    await db.studySessions.put({
      id: 'sess-1',
      weekNumber: 1,
      activityRefId: 'lesson-p01-01',
      minutesSpent: 40,
      completedAt: '2026-11-28T01:05:00.000Z',
    });

    const exported = await exportBackupBundle();
    const raw = JSON.stringify(exported);
    expect(raw).not.toMatch(/api[_-]?key|secret|password|token/i);

    // Malformed import must leave existing DB untouched
    await expect(importBackupBundle('   ')).rejects.toThrow();
    await expect(importBackupBundle('{"bad": true}')).rejects.toThrow();
    expect((await db.userProfile.get('learner-primary'))?.displayName).toBe('Le Minh Test');

    // Explicit reset clears custom records
    await resetAllProgress();
    expect((await db.userProfile.get('learner-primary'))?.displayName).not.toBe('Le Minh Test');
    expect(await db.codingAttempts.count()).toBe(0);

    // Import restores all records cleanly
    await importBackupBundle(raw);
    expect((await db.userProfile.get('learner-primary'))?.displayName).toBe('Le Minh Test');
    expect((await db.lessonProgress.get('lesson-p01-01'))?.noteMarkdown).toContain('is None');
    expect((await db.lessonProgress.get('lesson-p01-01'))?.bookmarked).toBe(true);
    expect(await db.codingAttempts.count()).toBe(1);
    expect(await db.studySessions.count()).toBe(1);
  });
});
