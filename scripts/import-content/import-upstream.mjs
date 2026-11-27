#!/usr/bin/env node
/**
 * Deterministic, idempotent importer for pinned upstream content in reference/upstream-aifs/.
 * Security: Strictly static file reading via node:fs/node:path/node:crypto with path containment.
 * Never executes scripts, hooks, .claude/, skills/, or package.json inside reference/upstream-aifs/.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

const UPSTREAM_ROOT = path.resolve(REPO_ROOT, 'reference/upstream-aifs');
const OUTPUT_DIR = path.resolve(REPO_ROOT, 'content/imported');
const SUMMARY_PATH = path.resolve(REPO_ROOT, 'docs/research/IMPORT_SUMMARY.json');

const SOURCE_REPO = 'https://github.com/rohitg00/ai-engineering-from-scratch';
const PINNED_COMMIT = 'f5c9b4ac005ef93cc2200b565387f658660859e9';
// Deterministic ISO-8601 timestamp matching pinned commit f5c9b4ac005ef93cc2200b565387f658660859e9 (2026-11-27T14:19:37Z)
const PINNED_IMPORT_DATE = '2026-11-27T14:19:37.000Z';
const ROOT_LICENSE = 'MIT';

const PHASE_TITLES = {
  '00-setup-and-tooling': 'Setup & Tooling',
  '01-math-foundations': 'Math Foundations',
  '02-ml-fundamentals': 'ML Fundamentals',
  '03-deep-learning-core': 'Deep Learning Core',
  '04-computer-vision': 'Computer Vision',
  '05-nlp-foundations-to-advanced': 'NLP — Foundations to Advanced',
  '06-speech-and-audio': 'Speech & Audio',
  '07-transformers-deep-dive': 'Transformers Deep Dive',
  '08-generative-ai': 'Generative AI',
  '09-reinforcement-learning': 'Reinforcement Learning',
  '10-llms-from-scratch': 'LLMs from Scratch',
  '11-llm-engineering': 'LLM Engineering',
  '12-multimodal-ai': 'Multimodal AI',
  '13-tools-and-protocols': 'Tools & Protocols',
  '14-agent-engineering': 'Agent Engineering',
  '15-autonomous-systems': 'Autonomous Systems',
  '16-multi-agent-and-swarms': 'Multi-Agent & Swarms',
  '17-infrastructure-and-production': 'Infrastructure & Production',
  '18-ethics-safety-alignment': 'Ethics, Safety & Alignment',
  '19-capstone-projects': 'Capstone Projects',
};

function assertInside(rootDir, targetPath) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(targetPath);
  const rel = path.relative(resolvedRoot, resolvedTarget);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Path escapes allowed boundary: ${resolvedTarget} outside ${resolvedRoot}`);
  }
  return resolvedTarget;
}

function toPosix(p) {
  return p.replaceAll('\\', '/');
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256Text(text) {
  return sha256Buffer(Buffer.from(text, 'utf8'));
}

function verifyUpstreamPin() {
  if (!fs.existsSync(UPSTREAM_ROOT)) {
    throw new Error(`Upstream directory not found: ${UPSTREAM_ROOT}`);
  }
  const headPath = assertInside(UPSTREAM_ROOT, path.join(UPSTREAM_ROOT, '.git', 'HEAD'));
  if (!fs.existsSync(headPath)) {
    throw new Error(`Upstream .git/HEAD missing at ${headPath}`);
  }
  const headValue = fs.readFileSync(headPath, 'utf8').trim();
  if (headValue !== PINNED_COMMIT) {
    throw new Error(
      `Upstream HEAD mismatch! Expected detached commit ${PINNED_COMMIT}, found "${headValue}".`,
    );
  }
  const licensePath = assertInside(UPSTREAM_ROOT, path.join(UPSTREAM_ROOT, 'LICENSE'));
  if (!fs.existsSync(licensePath)) {
    throw new Error('Upstream root LICENSE file missing.');
  }
  const licenseText = fs.readFileSync(licensePath, 'utf8');
  if (!licenseText.includes('MIT License')) {
    throw new Error('Unexpected root LICENSE content; expected MIT License.');
  }
}

function sortedDirs(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.isSymbolicLink())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en'));
}

function walkFilesSorted(baseDir, currentDir = baseDir) {
  if (!fs.existsSync(currentDir)) return [];
  const results = [];
  const entries = fs
    .readdirSync(currentDir, { withFileTypes: true })
    .filter((entry) => !entry.isSymbolicLink())
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));

  for (const entry of entries) {
    const abs = assertInside(baseDir, path.join(currentDir, entry.name));
    if (entry.isDirectory()) {
      results.push(...walkFilesSorted(baseDir, abs));
    } else if (entry.isFile()) {
      results.push(abs);
    }
  }
  return results;
}

function parseDurationMinutes(timeRaw) {
  if (!timeRaw) return 45;
  const s = timeRaw.toLowerCase();
  const hrMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:hour|hours|hr|hrs|h)\b/);
  const minMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:minute|minutes|min|mins|m)\b/);
  let total = 0;
  if (hrMatch) total += Math.round(parseFloat(hrMatch[1]) * 60);
  if (minMatch) total += Math.round(parseFloat(minMatch[1]));
  if (total > 0) return total;
  const numMatch = s.match(/(\d+)/);
  return numMatch ? parseInt(numMatch[1], 10) : 45;
}

function cleanInlineMarkdown(text) {
  return String(text || '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseLessonMarkdown(mdText, fallbackSlug) {
  const normalized = mdText.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  let title = '';
  let tagline = '';
  let lessonType = 'Learn';
  let languages = [];
  let prerequisitesRaw = 'None';
  let timeRaw = '~45 minutes';

  const headings = [];
  const sections = [];
  let currentSection = null;
  let inFence = false;
  let fenceToken = '';
  const proseParagraphs = [];
  let activePara = [];

  function flushPara() {
    if (activePara.length > 0) {
      const joined = cleanInlineMarkdown(activePara.join(' '));
      if (joined) proseParagraphs.push(joined);
      activePara = [];
    }
  }

  for (const line of lines) {
    const trimmed = line.trim();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      flushPara();
      if (!inFence) {
        inFence = true;
        fenceToken = fenceMatch[1][0];
      } else if (trimmed.startsWith(fenceToken.repeat(3))) {
        inFence = false;
        fenceToken = '';
      }
      if (currentSection) currentSection.lines.push(line);
      continue;
    }

    if (inFence) {
      if (currentSection) currentSection.lines.push(line);
      continue;
    }

    if (!title && /^#\s+/.test(trimmed)) {
      title = cleanInlineMarkdown(trimmed.replace(/^#\s+/, ''));
      continue;
    }

    if (!tagline && /^>\s+/.test(trimmed)) {
      tagline = cleanInlineMarkdown(trimmed.replace(/^>\s+/, ''));
      continue;
    }

    const metaMatch = trimmed.match(/^\*\*(Type|Languages|Prerequisites|Time):\*\*\s*(.+)$/i);
    if (metaMatch) {
      const key = metaMatch[1].toLowerCase();
      const val = metaMatch[2].trim();
      if (key === 'type') lessonType = val;
      else if (key === 'languages') {
        languages = val === '--' ? [] : val.split(',').map((s) => s.trim()).filter(Boolean);
      } else if (key === 'prerequisites') prerequisitesRaw = val;
      else if (key === 'time') timeRaw = val;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      const level = headingMatch[1].length;
      const headingText = cleanInlineMarkdown(headingMatch[2]);
      headings.push({ level, text: headingText });
      if (currentSection) {
        sections.push({
          heading: currentSection.heading,
          level: currentSection.level,
          body: currentSection.lines.join('\n').trim(),
        });
      }
      currentSection = { heading: headingText, level, lines: [] };
      continue;
    }

    if (currentSection) currentSection.lines.push(line);

    if (!trimmed) {
      flushPara();
    } else if (
      !/^(\||---|===|[-*+]\s|\d+[.)]\s)/.test(trimmed) &&
      proseParagraphs.length < 4
    ) {
      activePara.push(trimmed);
    }
  }
  flushPara();
  if (currentSection) {
    sections.push({
      heading: currentSection.heading,
      level: currentSection.level,
      body: currentSection.lines.join('\n').trim(),
    });
  }

  if (!title) {
    title = fallbackSlug
      .replace(/^\d+-/, '')
      .split('-')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }

  const objSection = sections.find((s) => /^learning objectives$/i.test(s.heading));
  const learningObjectives = objSection
    ? objSection.body
        .split('\n')
        .map((l) => l.trim().match(/^[-*+]\s+(.+)$/)?.[1])
        .filter(Boolean)
        .map(cleanInlineMarkdown)
    : [];

  const exSection = sections.find((s) => /^exercises?$/i.test(s.heading));
  const hintSection = sections.find((s) => /^hints?$/i.test(s.heading));
  const hintsMap = new Map();
  if (hintSection) {
    for (const line of hintSection.body.split('\n')) {
      const m = line.trim().match(/^\*\*Exercise\s+(\d+)\.?\*\*\s*(.+)$/i);
      if (m) hintsMap.set(parseInt(m[1], 10), m[2].trim());
    }
  }

  const exercises = [];
  if (exSection) {
    for (const line of exSection.body.split('\n')) {
      const m = line.trim().match(/^(\d+)[.)]\s+(.+)$/);
      if (m) {
        const idx = parseInt(m[1], 10);
        exercises.push({
          index: idx,
          prompt: m[2].trim(),
          hint: hintsMap.get(idx) || null,
        });
      }
    }
  }

  const keyTermsSection = sections.find((s) => /^key terms$/i.test(s.heading));
  const keyTerms = [];
  if (keyTermsSection) {
    for (const line of keyTermsSection.body.split('\n')) {
      const t = line.trim();
      if (!t.startsWith('|') || /^\|[\s-|]+\|$/.test(t) || /^\|\s*Term\s*\|/i.test(t)) continue;
      const cells = t
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length >= 2 && cells[0]) {
        keyTerms.push({
          term: cleanInlineMarkdown(cells[0]),
          misconceptionOrColloquial: cleanInlineMarkdown(cells[1] || ''),
          definition: cleanInlineMarkdown(cells[2] || cells[1] || ''),
        });
      }
    }
  }

  const furtherSection = sections.find((s) => /^further reading$/i.test(s.heading));
  const furtherReading = [];
  if (furtherSection) {
    for (const m of furtherSection.body.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g)) {
      furtherReading.push({ title: m[1].trim(), url: m[2].trim() });
    }
  }

  const rawDesc = [tagline, proseParagraphs[0]].filter(Boolean).join(' — ') || title;
  const description = rawDesc.length > 260 ? `${rawDesc.slice(0, 257).trimEnd()}...` : rawDesc;

  return {
    title,
    tagline: tagline || title,
    description,
    lessonType,
    languages,
    prerequisitesRaw,
    timeRaw,
    estMinutes: parseDurationMinutes(timeRaw),
    learningObjectives,
    headings,
    sections,
    exercises,
    keyTerms,
    furtherReading,
    markdown: normalized,
  };
}

function parseQuiz(quizAbsPath) {
  if (!fs.existsSync(quizAbsPath)) return [];
  const raw = JSON.parse(fs.readFileSync(quizAbsPath, 'utf8'));
  const list = Array.isArray(raw) ? raw : Array.isArray(raw.questions) ? raw.questions : [];
  return list
    .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options))
    .map((q, idx) => ({
      index: idx + 1,
      stage: typeof q.stage === 'string' ? q.stage : 'check',
      question: q.question.trim(),
      options: q.options.map((opt) => String(opt)),
      correctIndex: typeof q.correct === 'number' ? q.correct : 0,
      explanation: typeof q.explanation === 'string' ? q.explanation.trim() : '',
    }));
}

function readPythonFiles(lessonDir) {
  const pyFiles = [];
  const otherCodePaths = [];
  for (const sub of ['code', 'tests']) {
    const subDir = assertInside(lessonDir, path.join(lessonDir, sub));
    if (!fs.existsSync(subDir)) continue;
    for (const fileAbs of walkFilesSorted(lessonDir, subDir)) {
      const relFromUpstream = toPosix(path.relative(UPSTREAM_ROOT, fileAbs));
      const relFromLesson = toPosix(path.relative(lessonDir, fileAbs));
      const ext = path.extname(fileAbs).toLowerCase();
      if (ext === '.py') {
        const content = fs.readFileSync(fileAbs, 'utf8').replace(/\r\n/g, '\n');
        pyFiles.push({
          relativePath: relFromLesson,
          originalPath: relFromUpstream,
          kind: sub === 'tests' || relFromLesson.includes('/test') ? 'test' : 'source',
          bytes: Buffer.byteLength(content, 'utf8'),
          sha256: sha256Text(content),
          source: content,
        });
      } else {
        otherCodePaths.push(relFromUpstream);
      }
    }
  }
  return { pyFiles, otherCodePaths };
}

function readAssets(lessonDir) {
  const assetsDir = assertInside(lessonDir, path.join(lessonDir, 'assets'));
  if (!fs.existsSync(assetsDir)) return [];
  const assets = [];
  for (const fileAbs of walkFilesSorted(lessonDir, assetsDir)) {
    const buf = fs.readFileSync(fileAbs);
    assets.push({
      filename: path.basename(fileAbs),
      originalPath: toPosix(path.relative(UPSTREAM_ROOT, fileAbs)),
      ext: path.extname(fileAbs).toLowerCase(),
      bytes: buf.length,
      sha256: sha256Buffer(buf),
    });
  }
  return assets;
}

function readOutputsAndMission(lessonDir) {
  const outputs = [];
  const outputsDir = assertInside(lessonDir, path.join(lessonDir, 'outputs'));
  if (fs.existsSync(outputsDir)) {
    for (const fileAbs of walkFilesSorted(lessonDir, outputsDir)) {
      const ext = path.extname(fileAbs).toLowerCase();
      if (ext === '.md' || ext === '.json' || ext === '.txt') {
        outputs.push({
          filename: path.basename(fileAbs),
          originalPath: toPosix(path.relative(UPSTREAM_ROOT, fileAbs)),
        });
      }
    }
  }
  const missionAbs = assertInside(lessonDir, path.join(lessonDir, 'mission.md'));
  const mission = fs.existsSync(missionAbs)
    ? fs.readFileSync(missionAbs, 'utf8').replace(/\r\n/g, '\n').trim()
    : null;
  return { outputs, mission };
}

function deriveKeywords(parsed, phaseSlug, lessonSlug) {
  const words = new Set();
  const rawTokens = [
    parsed.title,
    phaseSlug,
    lessonSlug,
    ...parsed.headings.map((h) => h.text),
    ...parsed.keyTerms.map((k) => k.term),
  ]
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9_+.-]+/);
  for (const t of rawTokens) {
    if (t.length >= 2 && !/^\d+$/.test(t)) words.add(t);
  }
  return [...words].sort((a, b) => a.localeCompare(b, 'en')).slice(0, 32);
}

function stableJson(obj) {
  return `${JSON.stringify(obj, null, 2)}\n`;
}

function syncOutputs(plannedFiles) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(path.join(OUTPUT_DIR, 'phases'), { recursive: true });
  fs.mkdirSync(path.dirname(SUMMARY_PATH), { recursive: true });

  const allowedTargets = new Set(plannedFiles.keys());

  // Remove any stale files inside content/imported/ not in current deterministic set
  for (const existingAbs of walkFilesSorted(OUTPUT_DIR, OUTPUT_DIR)) {
    if (!allowedTargets.has(existingAbs)) {
      fs.unlinkSync(existingAbs);
    }
  }

  const checksums = {};
  for (const [absPath, content] of [...plannedFiles.entries()].sort((a, b) =>
    a[0].localeCompare(b[0], 'en'),
  )) {
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, 'utf8');
    const rel = toPosix(path.relative(REPO_ROOT, absPath));
    checksums[rel] = sha256Text(content);
  }
  return checksums;
}

function main() {
  verifyUpstreamPin();

  const phasesRoot = assertInside(UPSTREAM_ROOT, path.join(UPSTREAM_ROOT, 'phases'));
  const phaseDirs = sortedDirs(phasesRoot);
  if (phaseDirs.length === 0) {
    throw new Error('No phase directories found under reference/upstream-aifs/phases/');
  }

  const seenIds = new Set();
  const manifestLessons = [];
  const indexLessons = [];
  const phaseSummaries = [];
  const plannedFiles = new Map();

  let totalPythonFiles = 0;
  let totalQuizQuestions = 0;
  let totalExercises = 0;
  let totalAssets = 0;
  let totalEstMinutes = 0;

  for (const phaseSlug of phaseDirs) {
    const phaseNumberMatch = phaseSlug.match(/^(\d{2})-/);
    if (!phaseNumberMatch) {
      throw new Error(`Unexpected phase directory naming: ${phaseSlug}`);
    }
    const phaseNumStr = phaseNumberMatch[1];
    const phaseNumber = parseInt(phaseNumStr, 10);
    const phaseId = `phase-${phaseNumStr}`;
    const phaseTitle =
      PHASE_TITLES[phaseSlug] ||
      phaseSlug
        .replace(/^\d{2}-/, '')
        .split('-')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ');
    const chunkRelPath = `phases/${phaseId}.json`;
    const chunkAbsPath = assertInside(OUTPUT_DIR, path.join(OUTPUT_DIR, chunkRelPath));

    const phaseAbsDir = assertInside(phasesRoot, path.join(phasesRoot, phaseSlug));
    const lessonDirs = sortedDirs(phaseAbsDir);
    const phaseLessonRecords = [];

    for (const lessonSlug of lessonDirs) {
      const lessonAbsDir = assertInside(phaseAbsDir, path.join(phaseAbsDir, lessonSlug));
      const mdAbsPath = assertInside(lessonAbsDir, path.join(lessonAbsDir, 'docs', 'en.md'));
      if (!fs.existsSync(mdAbsPath)) {
        throw new Error(`Missing docs/en.md in ${phaseSlug}/${lessonSlug}`);
      }

      const id = `aifs-p${phaseNumStr}-${lessonSlug}`;
      if (seenIds.has(id)) {
        throw new Error(`Duplicate generated lesson ID detected: ${id}`);
      }
      seenIds.add(id);

      const originalPath = toPosix(path.relative(UPSTREAM_ROOT, mdAbsPath));
      const mdText = fs.readFileSync(mdAbsPath, 'utf8');
      const parsed = parseLessonMarkdown(mdText, lessonSlug);

      const quizAbsPath = assertInside(lessonAbsDir, path.join(lessonAbsDir, 'quiz.json'));
      const quiz = parseQuiz(quizAbsPath);
      const { pyFiles, otherCodePaths } = readPythonFiles(lessonAbsDir);
      const assets = readAssets(lessonAbsDir);
      const { outputs, mission } = readOutputsAndMission(lessonAbsDir);

      const contentFingerprint = sha256Text(
        JSON.stringify({
          mdSha: sha256Text(parsed.markdown),
          pyShas: pyFiles.map((f) => f.sha256),
          quiz,
          assetShas: assets.map((a) => a.sha256),
        }),
      );

      const provenance = {
        sourceRepo: SOURCE_REPO,
        sourceCommit: PINNED_COMMIT,
        originalPath,
        license: ROOT_LICENSE,
        importDate: PINNED_IMPORT_DATE,
        translationStatus: 'ORIGINAL_ENGLISH',
        reviewStatus: 'UNREVIEWED_IMPORT',
      };

      const fullRecord = {
        id,
        phaseId,
        phaseNumber,
        phaseSlug,
        lessonSlug,
        chunkFile: `content/imported/${chunkRelPath}`,
        ...provenance,
        title: parsed.title,
        tagline: parsed.tagline,
        description: parsed.description,
        lessonType: parsed.lessonType,
        languages: parsed.languages,
        prerequisitesRaw: parsed.prerequisitesRaw,
        timeRaw: parsed.timeRaw,
        estMinutes: parsed.estMinutes,
        learningObjectives: parsed.learningObjectives,
        headings: parsed.headings,
        sections: parsed.sections,
        markdown: parsed.markdown,
        pythonFiles: pyFiles,
        otherCodeFiles: otherCodePaths,
        exercises: parsed.exercises,
        quiz,
        keyTerms: parsed.keyTerms,
        furtherReading: parsed.furtherReading,
        outputs,
        assets,
        mission,
        contentSha256: contentFingerprint,
      };

      const manifestRecord = {
        id,
        phaseId,
        phaseNumber,
        phaseSlug,
        lessonSlug,
        chunkFile: `content/imported/${chunkRelPath}`,
        ...provenance,
        title: parsed.title,
        description: parsed.description,
        lessonType: parsed.lessonType,
        languages: parsed.languages,
        estMinutes: parsed.estMinutes,
        hasPython: pyFiles.length > 0,
        pythonFileCount: pyFiles.length,
        hasQuiz: quiz.length > 0,
        quizQuestionCount: quiz.length,
        exerciseCount: parsed.exercises.length,
        assetCount: assets.length,
        contentSha256: contentFingerprint,
      };

      const indexRecord = {
        id,
        phaseId,
        phaseNumber,
        chunkFile: `content/imported/${chunkRelPath}`,
        ...provenance,
        title: parsed.title,
        description: parsed.description,
        estMinutes: parsed.estMinutes,
        hasPython: pyFiles.length > 0,
        hasQuiz: quiz.length > 0,
        exerciseCount: parsed.exercises.length,
        headings: parsed.headings.map((h) => h.text),
        keywords: deriveKeywords(parsed, phaseSlug, lessonSlug),
      };

      phaseLessonRecords.push(fullRecord);
      manifestLessons.push(manifestRecord);
      indexLessons.push(indexRecord);

      totalPythonFiles += pyFiles.length;
      totalQuizQuestions += quiz.length;
      totalExercises += parsed.exercises.length;
      totalAssets += assets.length;
      totalEstMinutes += parsed.estMinutes;
    }

    const phaseChunkObj = {
      schemaVersion: 1,
      sourceRepo: SOURCE_REPO,
      sourceCommit: PINNED_COMMIT,
      license: ROOT_LICENSE,
      importDate: PINNED_IMPORT_DATE,
      phaseId,
      phaseNumber,
      phaseSlug,
      phaseTitle,
      totalLessons: phaseLessonRecords.length,
      lessons: phaseLessonRecords,
    };

    plannedFiles.set(chunkAbsPath, stableJson(phaseChunkObj));
    phaseSummaries.push({
      phaseId,
      phaseNumber,
      phaseSlug,
      phaseTitle,
      chunkFile: `content/imported/${chunkRelPath}`,
      lessonCount: phaseLessonRecords.length,
      estMinutes: phaseLessonRecords.reduce((acc, l) => acc + l.estMinutes, 0),
    });
  }

  const totals = {
    phases: phaseSummaries.length,
    lessons: manifestLessons.length,
    pythonFiles: totalPythonFiles,
    quizQuestions: totalQuizQuestions,
    exercises: totalExercises,
    assets: totalAssets,
    estimatedMinutes: totalEstMinutes,
  };

  const manifestAbs = assertInside(OUTPUT_DIR, path.join(OUTPUT_DIR, 'manifest.json'));
  plannedFiles.set(
    manifestAbs,
    stableJson({
      schemaVersion: 1,
      sourceRepo: SOURCE_REPO,
      sourceCommit: PINNED_COMMIT,
      license: ROOT_LICENSE,
      importDate: PINNED_IMPORT_DATE,
      totals,
      phases: phaseSummaries,
      lessons: manifestLessons,
    }),
  );

  const indexAbs = assertInside(OUTPUT_DIR, path.join(OUTPUT_DIR, 'index.json'));
  plannedFiles.set(
    indexAbs,
    stableJson({
      schemaVersion: 1,
      sourceRepo: SOURCE_REPO,
      sourceCommit: PINNED_COMMIT,
      license: ROOT_LICENSE,
      importDate: PINNED_IMPORT_DATE,
      totalLessons: indexLessons.length,
      lessons: indexLessons,
    }),
  );

  const outputChecksums = syncOutputs(plannedFiles);

  const summaryPayload = {
    schemaVersion: 1,
    importer: 'scripts/import-content/import-upstream.mjs',
    sourceRepo: SOURCE_REPO,
    sourceCommit: PINNED_COMMIT,
    license: ROOT_LICENSE,
    importDate: PINNED_IMPORT_DATE,
    translationStatusDefault: 'ORIGINAL_ENGLISH',
    reviewStatusDefault: 'UNREVIEWED_IMPORT',
    totals,
    phases: phaseSummaries,
    sampleLessonIds: manifestLessons.slice(0, 5).map((l) => l.id),
    outputFiles: Object.keys(outputChecksums).length,
    outputSha256: outputChecksums,
  };
  fs.writeFileSync(SUMMARY_PATH, stableJson(summaryPayload), 'utf8');

  console.log(
    `Imported ${totals.lessons} lessons across ${totals.phases} phases (${totals.pythonFiles} Python files, ${totals.quizQuestions} quiz questions, ${totals.exercises} exercises, ${totals.assets} assets) cleanly.`,
  );
}

main();
