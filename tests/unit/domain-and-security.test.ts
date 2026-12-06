import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  AssessmentResultSchema,
  AssessmentSchema,
  BackupExportBundleSchema,
  CareerRequirementSchema,
  CodingAttemptSchema,
  CourseSchema,
  CurriculumVersionSchema,
  ExerciseSchema,
  GlossaryEntrySchema,
  LessonProgressSchema,
  LessonSchema,
  ModuleSchema,
  PhaseSchema,
  PrerequisiteSchema,
  ProjectMilestoneSchema,
  ProjectSchema,
  ResourceSchema,
  ReviewScheduleSchema,
  SCHEMA_VERSION,
  SkillEvidenceSchema,
  SkillSchema,
  StudySessionSchema,
  TestCaseSchema,
  TrackSchema,
  UserProfileSchema,
  VocabularyEntrySchema,
} from '@/types/domain';
import {
  CAREER_TARGETS,
  COURSE_SPEC,
  DETAILED_LESSONS,
  DETAILED_PROJECTS,
  GLOSSARY,
  MODULES,
  PHASES,
  SKILLS,
  SOURCES,
  TRACKS,
  VERTICAL_EXERCISES,
  VOCABULARY_DECK,
  ASSESSMENTS,
} from '@/lib/content/curriculum';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import {
  createInitialHintState,
  getVisibleHints,
  revealNextHint,
} from '@/lib/mentor/hints';
import { DEFAULT_AI_MENTOR_CONFIG, requestMentorHint } from '@/lib/mentor/adapter';
import { PyodideRunnerClient, type WorkerLike } from '@/lib/code-runner/pyodideClient';
import { capOutputText, translatePythonErrorToVi } from '@/lib/code-runner/errorHints';

describe('Zod Domain Schemas (All 24 Entities)', () => {
  it('validates real curriculum fixtures across static domain schemas', () => {
    expect(CourseSchema.safeParse(COURSE_SPEC).success).toBe(true);
    expect(TrackSchema.safeParse(TRACKS[0]).success).toBe(true);
    expect(PhaseSchema.safeParse(PHASES[0]).success).toBe(true);
    expect(ModuleSchema.safeParse(MODULES[0]).success).toBe(true);
    expect(SkillSchema.safeParse(SKILLS[0]).success).toBe(true);
    expect(LessonSchema.safeParse(DETAILED_LESSONS['lesson-p01-01']).success).toBe(true);
    expect(
      PrerequisiteSchema.safeParse({
        fromId: 'assess-diag-00',
        toId: 'lesson-p01-01',
        kind: 'ASSESSMENT_GATE',
      }).success,
    ).toBe(true);
    expect(ExerciseSchema.safeParse(VERTICAL_EXERCISES[0]).success).toBe(true);
    expect(TestCaseSchema.safeParse(VERTICAL_EXERCISES[0]?.testCases[0]).success).toBe(true);
    expect(AssessmentSchema.safeParse(ASSESSMENTS[0]).success).toBe(true);
    expect(ProjectSchema.safeParse(DETAILED_PROJECTS[0]).success).toBe(true);
    expect(ProjectMilestoneSchema.safeParse(DETAILED_PROJECTS[0]?.milestones[0]).success).toBe(true);
    expect(ResourceSchema.safeParse(SOURCES[0]).success).toBe(true);
    expect(GlossaryEntrySchema.safeParse(GLOSSARY[0]).success).toBe(true);
    expect(VocabularyEntrySchema.safeParse(VOCABULARY_DECK[0]).success).toBe(true);
    expect(CareerRequirementSchema.safeParse(CAREER_TARGETS[0]?.requirements[0]).success).toBe(true);
  });

  it('validates persisted entities and rejects corrupted payloads', () => {
    const now = '2026-11-28T00:00:00.000Z';
    const profile = {
      id: 'learner-primary' as const,
      displayName: 'SV Nam 3',
      weeklyBudgetMinutes: 420,
      activeCareerTargetId: 'career-fpt-ai-intern',
      themePreference: 'dark' as const,
      onboardingCompleted: true,
      diagnosticResult: null,
      updatedAt: now,
    };
    expect(UserProfileSchema.safeParse(profile).success).toBe(true);
    expect(UserProfileSchema.safeParse({ ...profile, weeklyBudgetMinutes: 500 }).success).toBe(false);

    expect(
      LessonProgressSchema.safeParse({
        lessonId: 'lesson-p01-01',
        masteryState: 'LEARNING',
        viewedAt: now,
        completedReading: false,
        bookmarked: true,
        noteMarkdown: 'note',
        passedExerciseIds: [],
        independentSolveExerciseIds: [],
        lastScore: null,
        updatedAt: now,
      }).success,
    ).toBe(true);

    expect(
      CodingAttemptSchema.safeParse({
        id: 'att-1',
        exerciseId: 'ex-1',
        lessonId: 'lesson-p01-01',
        code: 'x = 1',
        passed: true,
        passedTests: 1,
        totalTests: 1,
        stdout: '1',
        stderr: '',
        maxHintLevelUsed: 2,
        usedSolutionReveal: false,
        durationMs: 12,
        createdAt: now,
      }).success,
    ).toBe(true);
    expect(
      CodingAttemptSchema.safeParse({
        id: 'att-bad',
        exerciseId: 'ex-1',
        lessonId: 'lesson-p01-01',
        code: '',
        passed: false,
        passedTests: 0,
        totalTests: 1,
        stdout: '',
        stderr: '',
        maxHintLevelUsed: 7,
        usedSolutionReveal: false,
        durationMs: 1,
        createdAt: now,
      }).success,
    ).toBe(false);

    expect(
      AssessmentResultSchema.safeParse({
        id: 'ar-1',
        assessmentId: 'assess-p01-mastery',
        score: 0.9,
        passed: true,
        examMode: true,
        domainBreakdown: { PY_REFS: 1 },
        answers: { 'p01-q1': 0 },
        completedAt: now,
      }).success,
    ).toBe(true);

    expect(
      SkillEvidenceSchema.safeParse({
        skillId: 'skill-py-syntax',
        masteryState: 'ASSESSMENT_PASSED',
        evidenceCount: 1,
        passedAssessmentIds: ['assess-p01-mastery'],
        independentExerciseIds: [],
        completedProjectIds: [],
        updatedAt: now,
      }).success,
    ).toBe(true);

    expect(
      StudySessionSchema.safeParse({
        id: 'ss-1',
        weekNumber: 1,
        activityRefId: 'lesson-p01-01',
        minutesSpent: 40,
        completedAt: now,
      }).success,
    ).toBe(true);

    expect(
      ReviewScheduleSchema.safeParse({
        id: 'rev-1',
        itemId: 'lesson-p01-01',
        itemType: 'LESSON',
        titleVi: 'Aliasing',
        dueAt: now,
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 1,
        lapses: 0,
        lastReviewedAt: now,
      }).success,
    ).toBe(true);

    expect(
      CurriculumVersionSchema.safeParse({
        id: 'active-curriculum',
        curriculumVersion: '1.0.0',
        graphSchemaVersion: 2,
        dbSchemaVersion: SCHEMA_VERSION,
        updatedAt: now,
      }).success,
    ).toBe(true);

    expect(BackupExportBundleSchema.safeParse({ schemaVersion: 2 }).success).toBe(false);
  });
});

describe('MarkdownLesson XSS Sanitization', () => {
  it('strips raw script/onerror HTML and neutralizes javascript: hrefs', () => {
    const evilMarkdown = [
      '# Tieu de an toan',
      '<script>window.__evil = true;</script>',
      '<img src="x" onerror="window.__evil = true" />',
      '[Bam vao day](javascript:alert(1))',
      '[Lien ket hop le](https://docs.python.org/3/tutorial/)',
    ].join('\n\n');

    const { container } = render(React.createElement(MarkdownLesson, { content: evilMarkdown }));
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    const links = Array.from(container.querySelectorAll('a'));
    expect(links.every((a) => !a.getAttribute('href')?.startsWith('javascript:'))).toBe(true);
    expect(screen.getByText('Lien ket hop le').closest('a')).toHaveAttribute(
      'href',
      'https://docs.python.org/3/tutorial/',
    );
  });
});

describe('6-Level Authored Hint Ladder & Disabled-By-Default AI Mentor', () => {
  it('gates L6 behind explicit confirmation and keeps AI mentor off by default & locked in Exam Mode', async () => {
    const ex = VERTICAL_EXERCISES[0]!;
    let state = createInitialHintState(ex.id);
    expect(getVisibleHints(ex, state.highestLevelRevealed)).toHaveLength(0);

    state = revealNextHint(state, 3, false);
    expect(state.highestLevelRevealed).toBe(3);
    expect(state.usedSolutionReveal).toBe(false);
    expect(getVisibleHints(ex, state.highestLevelRevealed)).toHaveLength(3);

    // Requesting L6 without confirm does NOT unlock L6 or mark usedSolutionReveal
    const blockedL6 = revealNextHint(state, 6, false);
    expect(blockedL6.highestLevelRevealed).toBe(3);
    expect(blockedL6.usedSolutionReveal).toBe(false);

    // Explicit confirm unlocks L6 and records usedSolutionReveal
    const confirmedL6 = revealNextHint(state, 6, true);
    expect(confirmedL6.highestLevelRevealed).toBe(6);
    expect(confirmedL6.usedSolutionReveal).toBe(true);

    expect(DEFAULT_AI_MENTOR_CONFIG.enabled).toBe(false);
    const disabledResp = await requestMentorHint({ config: DEFAULT_AI_MENTOR_CONFIG, examMode: false });
    expect(disabledResp.status).toBe('disabled');
    const examResp = await requestMentorHint({
      config: { enabled: true, providerLabel: 'Custom', endpointUrl: 'http://localhost:9999' },
      examMode: true,
    });
    expect(examResp.status).toBe('blocked_exam_mode');
  });
});

describe('PyodideRunnerClient Stop, Reset, Stdin & Error Translation', () => {
  it('handles explicit stop(), worker errors, output truncation and Vietnamese traceback hints', async () => {
    const listeners: Record<string, Array<(ev: { data?: unknown; message?: string }) => void>> = {
      message: [],
      error: [],
    };
    const terminateSpy = vi.fn();
    const postMessageSpy = vi.fn();
    const fakeWorker: WorkerLike = {
      postMessage: postMessageSpy,
      terminate: terminateSpy,
      addEventListener: (t, fn) => listeners[t]?.push(fn),
      removeEventListener: (t, fn) => {
        const arr = listeners[t];
        if (!arr) return;
        const idx = arr.indexOf(fn);
        if (idx >= 0) arr.splice(idx, 1);
      },
    };

    const client = new PyodideRunnerClient(() => fakeWorker);
    const runPromise = client.run({ code: 'while True: pass', stdin: '10\n20', timeoutMs: 5000 });
    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'RUN', stdin: '10\n20' }),
    );

    client.stop();
    const stoppedRes = await runPromise;
    expect(stoppedRes.status).toBe('stopped');
    expect(terminateSpy).toHaveBeenCalledTimes(1);

    // Respawns a fresh worker on subsequent run
    const nextRun = client.run({ code: 'print(1)', timeoutMs: 5000 });
    expect(postMessageSpy).toHaveBeenCalledTimes(2);
    const secondCallId = (postMessageSpy.mock.calls[1]?.[0] as { id: string }).id;
    for (const fn of [...(listeners.message ?? [])]) {
      fn({
        data: {
          id: secondCallId,
          type: 'RESULT',
          stdout: '1\n',
          stderr: '',
          truncated: false,
          testResults: [],
          durationMs: 4,
        },
      });
    }
    const okRes = await nextRun;
    expect(okRes.status).toBe('completed');
    expect(okRes.stdout).toBe('1\n');

    expect(translatePythonErrorToVi('IndentationError: expected an indented block')?.errorType).toBe(
      'IndentationError',
    );
    expect(translatePythonErrorToVi('SyntaxError: invalid syntax')?.errorType).toBe('SyntaxError');
    expect(translatePythonErrorToVi("NameError: name 'x' is not defined")?.errorType).toBe('NameError');
    expect(translatePythonErrorToVi('TypeError: unsupported operand type(s)')?.errorType).toBe(
      'TypeError',
    );
    expect(translatePythonErrorToVi('IndexError: list index out of range')?.errorType).toBe('IndexError');
    expect(translatePythonErrorToVi("KeyError: 'loss'")?.errorType).toBe('KeyError');
    expect(translatePythonErrorToVi('ValueError: invalid literal for int()')?.errorType).toBe(
      'ValueError',
    );
    expect(translatePythonErrorToVi('ZeroDivisionError: division by zero')?.errorType).toBe(
      'ZeroDivisionError',
    );
    expect(translatePythonErrorToVi('EOFError: Hết dòng dữ liệu')?.errorType).toBe('EOFError');
    expect(translatePythonErrorToVi('AssertionError')?.errorType).toBe('AssertionError');
    expect(
      translatePythonErrorToVi("ImportError: Module 'js' bị chặn trong sandbox trình duyệt của AI Forge V3.")
        ?.errorType,
    ).toBe('SandboxImportError');
    expect(translatePythonErrorToVi("ModuleNotFoundError: No module named 'torch'")?.errorType).toBe(
      'ModuleNotFoundError',
    );
    expect(translatePythonErrorToVi('')).toBeNull();

    const huge = 'a'.repeat(70 * 1024);
    const capped = capOutputText(huge);
    expect(capped.truncated).toBe(true);
    expect(Buffer.byteLength(capped.text, 'utf8')).toBeLessThan(68 * 1024);
  });
});
