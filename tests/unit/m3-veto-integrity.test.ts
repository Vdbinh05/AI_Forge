import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function readJson<T>(relPath: string): T {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8')) as T;
}

function listFilesRecursive(dir: string, ext: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results.sort();
}

function maxShare(counts: Record<number, number>): number {
  const vals = Object.values(counts);
  const total = vals.reduce((a, b) => a + b, 0);
  return total > 0 ? Math.max(...vals) / total : 0;
}

describe('Milestone 3 Professor VETO Remediation Invariants', () => {
  it('balances choice answer indices across exercises, quizChecks, assessments, and English readings', () => {
    const exCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const exFiles = fs.readdirSync(path.join(ROOT, 'content/exercises')).filter((f) => f.endsWith('.json'));
    let researchMcqOptions: string[] = [];
    for (const f of exFiles) {
      const data = readJson<{
        exercises: Array<{ id: string; modality: string; correctOptionIndex?: number; optionsVi?: string[] }>;
      }>(path.join('content/exercises', f));
      for (const ex of data.exercises) {
        if (ex.id === 'ex-p11-02-mcq-research-q') {
          researchMcqOptions = ex.optionsVi ?? [];
        }
        if ((ex.modality === 'MCQ' || ex.modality === 'PREDICT_OUTPUT') && typeof ex.correctOptionIndex === 'number') {
          exCounts[ex.correctOptionIndex] = (exCounts[ex.correctOptionIndex] ?? 0) + 1;
        }
      }
    }
    expect(maxShare(exCounts)).toBeLessThanOrEqual(0.35);
    expect(researchMcqOptions.join(' ')).not.toMatch(/chạy được trên mèo|hỗ trợ Java|100 GPU/i);

    const qcCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const lessonFiles = listFilesRecursive(path.join(ROOT, 'content/lessons'), '.json');
    expect(lessonFiles).toHaveLength(125);
    for (const lf of lessonFiles) {
      const l = JSON.parse(fs.readFileSync(lf, 'utf8')) as {
        quizChecks?: Array<{ correctIndex: number }>;
      };
      for (const qc of l.quizChecks ?? []) {
        qcCounts[qc.correctIndex] = (qcCounts[qc.correctIndex] ?? 0) + 1;
      }
    }
    expect(maxShare(qcCounts)).toBeLessThanOrEqual(0.35);

    const assessCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const assessFiles = fs.readdirSync(path.join(ROOT, 'content/assessments')).filter((f) => f.endsWith('.json'));
    for (const f of assessFiles) {
      const data = readJson<{
        assessments: Array<{ questions: Array<{ type: string; correctIndex?: number }> }>;
      }>(path.join('content/assessments', f));
      for (const a of data.assessments) {
        for (const q of a.questions) {
          if (q.type === 'SINGLE_CHOICE' && typeof q.correctIndex === 'number') {
            assessCounts[q.correctIndex] = (assessCounts[q.correctIndex] ?? 0) + 1;
          }
        }
      }
    }
    expect(maxShare(assessCounts)).toBeLessThanOrEqual(0.35);

    const readingCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const readings = readJson<{
      readings: Array<{ comprehensionQuestions: Array<{ correctIndex: number }> }>;
    }>('content/english/readings.json');
    for (const r of readings.readings) {
      for (const q of r.comprehensionQuestions) {
        readingCounts[q.correctIndex] = (readingCounts[q.correctIndex] ?? 0) + 1;
      }
    }
    expect(maxShare(readingCounts)).toBeLessThanOrEqual(0.35);
  });

  it('enforces 6 unique hints per exercise with zero L1-L5 spoilers/code leaks and honest translationStatus across all banks', () => {
    const spoilerRe = /(chọn|đáp án|phương án|lựa chọn)\s*(đầu tiên|thứ\s*\d+|\d+)/i;
    const codingModalities = new Set(['FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START']);
    const validStatuses = new Set(['AI_TECHNICALLY_REVIEWED', 'VIETNAMESE_AUTHORED', 'MACHINE_TRANSLATED']);
    const exFiles = fs.readdirSync(path.join(ROOT, 'content/exercises')).filter((f) => f.endsWith('.json'));
    let totalExercises = 0;
    for (const f of exFiles) {
      const data = readJson<{
        exercises: Array<{
          id: string;
          modality: string;
          referenceSolution: string;
          translationStatus?: string;
          hints: Array<{ level: number; contentVi: string }>;
        }>;
      }>(path.join('content/exercises', f));
      for (const ex of data.exercises) {
        totalExercises += 1;
        expect(validStatuses.has(ex.translationStatus ?? ''), `${ex.id} missing honest translationStatus`).toBe(true);
        const uniqueTexts = new Set(ex.hints.map((h) => h.contentVi.trim()));
        expect(uniqueTexts.size, `${ex.id} must have 6 distinct hints`).toBe(6);
        const refTrim = (ex.referenceSolution ?? '').trim();
        for (const h of ex.hints) {
          if (h.level <= 5) {
            expect(h.contentVi, `${ex.id} L${h.level} leaks choice index`).not.toMatch(spoilerRe);
            if (codingModalities.has(ex.modality) && refTrim.length > 20) {
              expect(h.contentVi, `${ex.id} L${h.level} leaks full referenceSolution`).not.toContain(refTrim);
            }
          }
        }
      }
    }
    // 315 baseline exercises + 2 L5 COLD_START exercises added to lesson-p05-05 & lesson-p05-10 = 317
    expect(totalExercises).toBe(317);

    const glossaryFiles = fs.readdirSync(path.join(ROOT, 'content/glossary')).filter((f) => f.endsWith('.json'));
    let glossaryCount = 0;
    for (const gf of glossaryFiles) {
      const gData = readJson<{ entries: Array<{ id: string; translationStatus?: string }> }>(
        path.join('content/glossary', gf),
      );
      for (const term of gData.entries) {
        glossaryCount += 1;
        expect(validStatuses.has(term.translationStatus ?? ''), `${term.id} missing translationStatus`).toBe(true);
      }
    }
    expect(glossaryCount).toBe(153);

    const readings = readJson<{
      readings: Array<{ id: string; translationStatus?: string }>;
    }>('content/english/readings.json');
    expect(readings.readings).toHaveLength(14);
    for (const r of readings.readings) {
      expect(validStatuses.has(r.translationStatus ?? ''), `${r.id} missing translationStatus`).toBe(true);
    }

    const allContentJson = listFilesRecursive(path.join(ROOT, 'content'), '.json');
    for (const jf of allContentJson) {
      const raw = fs.readFileSync(jf, 'utf8');
      expect(raw, `${jf} must never claim HUMAN_REVIEWED`).not.toContain('HUMAN_REVIEWED');
    }
  });

  it('verifies HIDDEN anti-hardcode test, 164/164 coding negativeMutants, CODE_DEBUG solutions, and ASCII KaTeX \\text{}', () => {
    const p01Vert = readJson<{
      exercises: Array<{
        id: string;
        testCases?: Array<{ visibility: string; testCode: string }>;
        negativeMutants?: string[];
      }>;
    }>('content/exercises/phase-01-vertical.json');
    const stdinEx = p01Vert.exercises.find((e) => e.id === 'ex-p01-02-stdin-summary');
    expect(stdinEx).toBeDefined();
    expect((stdinEx?.testCases ?? []).some((tc) => tc.visibility === 'HIDDEN')).toBe(true);

    const codingModalities = new Set(['FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START']);
    let totalCoding = 0;
    let totalMutants = 0;
    const exFiles = fs.readdirSync(path.join(ROOT, 'content/exercises')).filter((f) => f.endsWith('.json'));
    for (const f of exFiles) {
      const data = readJson<{
        exercises: Array<{ id: string; modality: string; negativeMutants?: string[] }>;
      }>(path.join('content/exercises', f));
      for (const ex of data.exercises) {
        if (codingModalities.has(ex.modality)) {
          totalCoding += 1;
          expect(
            ex.negativeMutants?.length ?? 0,
            `Coding exercise ${ex.id} must have >= 1 negativeMutant`,
          ).toBeGreaterThanOrEqual(1);
        }
        totalMutants += ex.negativeMutants?.length ?? 0;
      }
    }
    // 217 baseline coding exercises + 2 L5 COLD_START exercises added to lesson-p05-05 & lesson-p05-10 = 219
    expect(totalCoding).toBe(219);
    expect(totalMutants).toBeGreaterThanOrEqual(170);

    const assessFiles = fs.readdirSync(path.join(ROOT, 'content/assessments')).filter((f) => f.endsWith('.json'));
    let codeDebugCount = 0;
    for (const f of assessFiles) {
      const data = readJson<{
        assessments: Array<{ questions: Array<{ id: string; type: string; referenceSolution?: string }> }>;
      }>(path.join('content/assessments', f));
      for (const a of data.assessments) {
        for (const q of a.questions) {
          if (q.type === 'CODE_DEBUG') {
            codeDebugCount += 1;
            expect(q.referenceSolution?.trim().length ?? 0, `${q.id} missing referenceSolution`).toBeGreaterThan(10);
          }
        }
      }
    }
    expect(codeDebugCount).toBe(15);

    const allJsonFiles = listFilesRecursive(path.join(ROOT, 'content'), '.json');
    for (const jf of allJsonFiles) {
      const raw = fs.readFileSync(jf, 'utf8');
      const matches = raw.matchAll(/\\text\{([^}]*)\}/g);
      for (const m of matches) {
        expect(/[^\x00-\x7F]/.test(m[1]), `${jf} KaTeX \\text{${m[1]}} contains non-ASCII`).toBe(false);
      }
    }
  });
});
