#!/usr/bin/env node
/**
 * AI Forge V2 — M3 Content Validation Suite (18 rules)
 *
 * Modes:
 *   node scripts/validate-content/validate.mjs                 -> Full M3 strict check (all 125 lessons, 14 assessments, 100+ glossary, 12+ readings)
 *   node scripts/validate-content/validate.mjs --phase02-only  -> Strict validation scoped to Phase 0-2 + shared graph/sources/career/UX before peer batches land
 */

import fs from 'node:fs';
import path from 'node:path';
import { buildEvidenceIndex, evidenceIndexPath } from './evidence-index.mjs';

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const PHASE02_ONLY = args.has('--phase02-only');

const errors = [];
const warnings = [];

const VALID_RUNTIMES = new Set([
  'PYODIDE_BROWSER',
  'LOCAL_PYTHON_CPU',
  'LOCAL_RTX4060_GPU',
  'LOCAL_WSL2_DOCKER',
]);

const VALID_TRANSLATION_STATUS = new Set([
  'ORIGINAL_ENGLISH',
  'MACHINE_TRANSLATED',
  'AI_TECHNICALLY_REVIEWED',
  'VIETNAMESE_AUTHORED',
]);

const VALID_EXERCISE_LEVELS = new Set(['L1', 'L2', 'L3', 'L4', 'L5']);
const VALID_EXERCISE_MODALITIES = new Set([
  'MCQ',
  'PREDICT_OUTPUT',
  'FILL_BLANK',
  'DEBUG_REPAIR',
  'COLD_START',
]);
const CODING_MODALITIES = new Set(['FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START']);
const CHOICE_MODALITIES = new Set(['MCQ', 'PREDICT_OUTPUT']);

const VALID_ASSESSMENT_TYPES = new Set([
  'SINGLE_CHOICE',
  'MULTI_SELECT',
  'NUMERIC',
  'RUBRIC_SELF_REVIEW',
  'CODE_DEBUG',
]);

const KNOWN_APP_ROUTES = new Set([
  '/',
  '/onboarding',
  '/roadmap',
  '/learn',
  '/practice',
  '/assessments',
  '/projects',
  '/labs',
  '/english',
  '/career',
  '/notes',
  '/resources',
  '/settings',
]);

const PLACEHOLDER_PATTERNS = [
  /\bTODO\b/,
  /\bTBD\b/,
  /\bFIXME\b/i,
  /\blorem ipsum\b/i,
  /\bnội dung mẫu\b/i,
  /\bcoming soon\b/i,
  /\[\s*insert\s+[^\]]+\]/i,
  /biểu thức tương ứng/i,
];

const L5_SPACED_OPERATOR_RE = /(\+\s+=|-\s+=|\*\s+=|\/\s+=|>\s+=|<\s+=|!\s+=)/;

function extractTopLevelPythonDefs(codeStr, classesOnly = false) {
  if (typeof codeStr !== 'string') return [];
  const defs = [];
  for (const line of codeStr.split(/\r?\n/)) {
    const m = classesOnly
      ? line.match(/^class\s+([A-Za-z_]\w*)\b/)
      : line.match(/^(?:async\s+def|def|class)\s+([A-Za-z_]\w*)\b/);
    if (m) defs.push(m[1]);
  }
  return defs;
}

function stripStringsAndComments(rawLine) {
  let out = '';
  let inQuote = null;
  for (let i = 0; i < rawLine.length; i += 1) {
    const ch = rawLine[i];
    if (inQuote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === '#') {
      break;
    }
    out += ch;
  }
  return out;
}

function hasBalancedDelimitersInCodeBlock(hintText) {
  const blocks = [...hintText.matchAll(/```python\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
  const sample = blocks.length > 0 ? blocks.join('\n') : '';
  if (!sample) return true;
  let openParen = 0;
  let closeParen = 0;
  let openBracket = 0;
  let closeBracket = 0;
  for (const rawLine of sample.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('#')) continue;
    const withoutComment = stripStringsAndComments(rawLine);
    for (const ch of withoutComment) {
      if (ch === '(') openParen += 1;
      else if (ch === ')') closeParen += 1;
      else if (ch === '[') openBracket += 1;
      else if (ch === ']') closeBracket += 1;
    }
  }
  return openParen === closeParen && openBracket === closeBracket;
}

const CHOICE_SPOILER_RE =
  /(?:(?:đáp án|phương án|lựa chọn)\s*(?:đầu tiên|cuối cùng|thứ\s*\d+|\d+)|chọn\s*(?:đáp án|phương án|lựa chọn)\s*(?:đầu tiên|cuối cùng|thứ\s*\d+|\d+)|chọn\s+(?:đầu tiên|cuối cùng|thứ\s*\d+|\d+\s*(?:[.,)]|$)))/i;

const L4_CODE_SPOILER_RE = /(\bdef\s+\w+\(|\breturn\s+|```|\blambda\s+|\bimport\s+|print\s*\(\s*f["'])/;

// Discover canonical 15 lab IDs & linkedLessonIds from src/lib/labs/engines.ts
const validLabIds = new Set();
const labLinkedLessons = [];
const labsPath = path.join(ROOT, 'src', 'lib', 'labs', 'engines.ts');
if (fs.existsSync(labsPath)) {
  const labsSrc = fs.readFileSync(labsPath, 'utf8');
  for (const m of labsSrc.matchAll(/\bid:\s*'(lab-[^']+)'/g)) {
    validLabIds.add(m[1]);
  }
  for (const m of labsSrc.matchAll(/linkedLessonId:\s*'([^']+)'/g)) {
    labLinkedLessons.push(m[1]);
  }
}

const singleChoiceBanks = {
  exercisesByFile: new Map(),
  exercisesAll: [],
  quizChecksAll: [],
  quizChecksPhase02: [],
  assessmentsByFile: new Map(),
  assessmentsAll: [],
  readingsAll: [],
};

function recordChoiceIndex(bucket, idx) {
  if (typeof idx === 'number' && idx >= 0) bucket.push(idx);
}

function checkIndexBias(indices, label) {
  if (!Array.isArray(indices) || indices.length < 10) return;
  const counts = new Map();
  for (const idx of indices) counts.set(idx, (counts.get(idx) ?? 0) + 1);
  for (const [idx, count] of counts.entries()) {
    const ratio = count / indices.length;
    if (ratio > 0.45) {
      err(
        `Option-index bias in ${label}: ${(ratio * 100).toFixed(1)}% (${count}/${indices.length}) correct answers at index ${idx} (max allowed 45%).`,
      );
    }
  }
}

function checkKatexAsciiText(text, contextPath) {
  if (typeof text !== 'string' || !text.includes('\\text{')) return;
  const matches = text.match(/\\text\{[^}]*\}/g) ?? [];
  for (const m of matches) {
    if (/[^\x00-\x7F]/.test(m)) {
      err(`KaTeX non-ASCII symbol inside \\text{...} (${m}) in ${contextPath}`);
    }
  }
}

function hasOddPrecedingBackslashes(text, index) {
  let count = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i -= 1) {
    count += 1;
  }
  return count % 2 === 1;
}

function checkMarkdownTablePipes(text, contextPath) {
  if (typeof text !== 'string' || !text.includes('|')) return;
  const lines = text.split(/\r?\n/);
  let fenceChar = null;
  let fenceLen = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx];
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const rest = fenceMatch[2] ?? '';
      const markerChar = marker[0];
      if (fenceChar === null) {
        if (!(markerChar === '`' && rest.includes('`'))) {
          fenceChar = markerChar;
          fenceLen = marker.length;
        }
        continue;
      }
      if (markerChar === fenceChar && marker.length >= fenceLen && /^\s*$/.test(rest)) {
        fenceChar = null;
        fenceLen = 0;
      }
      continue;
    }
    if (fenceChar !== null) continue;
    if (!/^\s*\|.*\|\s*$/.test(line) || (!line.includes('$') && !line.includes('`'))) continue;

    let i = 0;
    while (i < line.length) {
      const ch = line[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '`') {
        let tickLen = 0;
        while (i + tickLen < line.length && line[i + tickLen] === '`') tickLen += 1;
        let j = i + tickLen;
        let closeIdx = -1;
        while (j < line.length) {
          if (line[j] === '`') {
            let runLen = 0;
            while (j + runLen < line.length && line[j + runLen] === '`') runLen += 1;
            if (runLen === tickLen) {
              closeIdx = j;
              break;
            }
            j += runLen;
          } else {
            j += 1;
          }
        }
        if (closeIdx !== -1) {
          const inner = line.slice(i + tickLen, closeIdx);
          for (let k = 0; k < inner.length; k += 1) {
            if (inner[k] === '|' && !hasOddPrecedingBackslashes(inner, k)) {
              err(
                `Unescaped pipe '|' inside inline code in Markdown table row (line ${lineIdx + 1}) in ${contextPath}; use '\\|' instead.`,
              );
              break;
            }
          }
          i = closeIdx + tickLen;
          continue;
        }
        i += tickLen;
        continue;
      }
      if (ch === '$') {
        if (line[i + 1] === '$') {
          let j = i + 2;
          let closeIdx = -1;
          while (j < line.length - 1) {
            if (line[j] === '\\') {
              j += 2;
              continue;
            }
            if (line[j] === '$' && line[j + 1] === '$') {
              closeIdx = j;
              break;
            }
            j += 1;
          }
          if (closeIdx !== -1) {
            const inner = line.slice(i + 2, closeIdx);
            for (let k = 0; k < inner.length; k += 1) {
              if (inner[k] === '|' && !hasOddPrecedingBackslashes(inner, k)) {
                err(
                  `Unescaped pipe '|' inside $$...$$ math in Markdown table row (line ${lineIdx + 1}) in ${contextPath}; use '\\lvert ... \\rvert' or '\\vert' instead.`,
                );
                break;
              }
            }
            i = closeIdx + 2;
            continue;
          }
        } else {
          const nextChar = line[i + 1];
          if (nextChar !== undefined && !/\s/.test(nextChar)) {
            let j = i + 1;
            let closeIdx = -1;
            while (j < line.length) {
              if (line[j] === '\\') {
                j += 2;
                continue;
              }
              if (line[j] === '$') {
                const prevChar = line[j - 1];
                const afterChar = line[j + 1];
                const validClose =
                  afterChar !== '$' &&
                  prevChar !== undefined &&
                  !/\s/.test(prevChar) &&
                  (afterChar === undefined || !/[0-9]/.test(afterChar));
                if (validClose) {
                  closeIdx = j;
                }
                break;
              }
              j += 1;
            }
            if (closeIdx !== -1) {
              const inner = line.slice(i + 1, closeIdx);
              for (let k = 0; k < inner.length; k += 1) {
                if (inner[k] === '|' && !hasOddPrecedingBackslashes(inner, k)) {
                  err(
                    `Unescaped pipe '|' inside $...$ math in Markdown table row (line ${lineIdx + 1}) in ${contextPath}; use '\\lvert ... \\rvert' or '\\vert' instead.`,
                  );
                  break;
                }
              }
              i = closeIdx + 1;
              continue;
            }
          }
        }
      }
      i += 1;
    }
  }
}

function err(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function readJson(relPath, required = true) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    if (required) err(`Missing required file: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (e) {
    err(`Invalid JSON in ${relPath}: ${e.message}`);
    return null;
  }
}

function scanPlaceholders(value, contextPath) {
  if (typeof value === 'string') {
    for (const pat of PLACEHOLDER_PATTERNS) {
      if (pat.test(value)) {
        err(`Forbidden placeholder/stub pattern (${pat}) found in ${contextPath}`);
      }
    }
    checkKatexAsciiText(value, contextPath);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanPlaceholders(item, `${contextPath}[${idx}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      scanPlaceholders(v, `${contextPath}.${k}`);
    }
  }
}

function checkInternalLinks(markdown, contextPath, validLessonIds, validExerciseIds) {
  if (typeof markdown !== 'string') return;
  if (markdown.includes('/labs/')) {
    const labRegex = /\/labs\/([a-z0-9-]+)/gi;
    let lm;
    while ((lm = labRegex.exec(markdown)) !== null) {
      if (validLabIds.size > 0 && !validLabIds.has(lm[1])) {
        err(`Broken internal lab link /labs/${lm[1]} in ${contextPath}`);
      }
    }
  }
  if (!markdown.includes('](/')) return;
  const linkRegex = /\[[^\]]+\]\((\/[^)\s]+)\)/g;
  let match;
  while ((match = linkRegex.exec(markdown)) !== null) {
    const rawHref = match[1].split('#')[0].split('?')[0];
    if (KNOWN_APP_ROUTES.has(rawHref)) continue;
    if (rawHref.startsWith('/learn/')) {
      const lid = rawHref.slice('/learn/'.length);
      if (!validLessonIds.has(lid)) {
        err(`Broken internal lesson link ${match[1]} in ${contextPath}`);
      }
      continue;
    }
    if (rawHref.startsWith('/practice/')) {
      const exId = rawHref.slice('/practice/'.length);
      if (validExerciseIds.size > 0 && !validExerciseIds.has(exId)) {
        err(`Broken internal exercise link ${match[1]} in ${contextPath}`);
      }
      continue;
    }
    if (rawHref.startsWith('/labs/')) {
      const labId = rawHref.slice('/labs/'.length);
      if (validLabIds.size > 0 && !validLabIds.has(labId)) {
        err(`Broken internal lab link ${match[1]} in ${contextPath}`);
      }
      continue;
    }
    if (rawHref.startsWith('/assessments/') || rawHref.startsWith('/projects/')) {
      continue;
    }
    err(`Unknown internal app link ${match[1]} in ${contextPath}`);
  }
}

function sameStringSet(a = [], b = []) {
  if (a.length !== b.length) return false;
  const sb = new Set(b);
  return a.every((x) => sb.has(x));
}

// --- Rule 1 & 3: CURRICULUM_GRAPH.json integrity + DAG cycle detection ---
const graph = readJson('content/curriculum/CURRICULUM_GRAPH.json');
const graphLessonsMap = new Map();
const graphAssessmentsMap = new Map();
const graphProjectsMap = new Map();
const graphSkillsSet = new Set();
const graphModulesMap = new Map();

if (graph) {
  const lessons = graph.nodes ?? [];
  const assessments = graph.assessments ?? [];
  const projects = graph.projects ?? [];
  const allNodes = [...lessons, ...assessments, ...projects];

  for (const s of graph.skills ?? []) graphSkillsSet.add(s.id);
  for (const m of graph.modules ?? []) graphModulesMap.set(m.id, m);

  const seenIds = new Set();
  for (const n of allNodes) {
    if (seenIds.has(n.id)) {
      err(`Duplicate entity ID in CURRICULUM_GRAPH.json: ${n.id}`);
    }
    seenIds.add(n.id);
  }

  for (const l of lessons) {
    graphLessonsMap.set(l.id, l);
    if (!VALID_RUNTIMES.has(l.executionRuntime)) {
      err(`Invalid executionRuntime on graph lesson ${l.id}: ${l.executionRuntime}`);
    }
  }
  for (const a of assessments) graphAssessmentsMap.set(a.id, a);
  for (const p of projects) {
    graphProjectsMap.set(p.id, p);
    if (!VALID_RUNTIMES.has(p.executionRuntime)) {
      err(`Invalid executionRuntime on project ${p.id}: ${p.executionRuntime}`);
    }
  }

  // Acyclic DAG topological verification across all nodes
  const inDegree = new Map();
  const adj = new Map();
  for (const n of allNodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const n of allNodes) {
    for (const prereq of n.prerequisites ?? []) {
      if (!seenIds.has(prereq)) {
        err(`Missing prerequisite node ${prereq} referenced by ${n.id}`);
        continue;
      }
      adj.get(prereq).push(n.id);
      inDegree.set(n.id, (inDegree.get(n.id) ?? 0) + 1);
    }
  }
  const queue = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  let visited = 0;
  while (queue.length > 0) {
    const cur = queue.shift();
    visited += 1;
    for (const next of adj.get(cur) ?? []) {
      const nextDeg = inDegree.get(next) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }
  if (visited !== allNodes.length) {
    err(`Cycle detected in CURRICULUM_GRAPH.json prerequisites (${visited}/${allNodes.length} visited)`);
  }
  for (const labLid of labLinkedLessons) {
    if (!graphLessonsMap.has(labLid)) {
      err(`src/lib/labs/engines.ts linkedLessonId ${labLid} does not exist in CURRICULUM_GRAPH.json`);
    }
  }
}

// --- Rule 12: pacing, curriculum coverage and prerequisite chronology ---
const weekly = readJson('content/curriculum/WEEKLY_PLAN.json');
if (weekly) {
  const weeks = weekly.weeks ?? [];
  const scheduled = new Map();
  let order = 0;
  let totalMinutes = 0;
  let first12Minutes = 0;
  let classifierFinishWeek;
  let cvGateWeek;
  for (const [index, week] of weeks.entries()) {
    const activities = week.activities ?? [];
    const minutes = activities.reduce((total, activity) => total + activity.minutes, 0);
    const reviewMinutes = activities.filter((activity) => activity.kind === 'review')
      .reduce((total, activity) => total + activity.minutes, 0);
    const lessonIds = activities.filter((activity) => activity.kind === 'lesson').map((activity) => activity.refId);
    const gateIds = activities.filter((activity) => ['assessment', 'project'].includes(activity.kind))
      .map((activity) => activity.refId);
    const expectedSegment = index < 12 ? 'core-12w' : 'extension-post-w12';
    if (week.week !== index + 1 || week.segment !== expectedSegment) {
      err(`Unexpected week/order segment in WEEKLY_PLAN.json at position ${index + 1}`);
    }
    if (minutes > 420 || week.maxAllowedMinutes !== 420 || reviewMinutes < 25) {
      err(`Week ${week.week} must fit 420 minutes and keep at least 25 minutes of review (total=${minutes}, review=${reviewMinutes})`);
    }
    if (week.totalMinutes !== minutes || week.reviewMinutes !== reviewMinutes ||
        week.lessonCount !== lessonIds.length || JSON.stringify(week.lessonIds) !== JSON.stringify(lessonIds) ||
        JSON.stringify(week.gateIds) !== JSON.stringify(gateIds)) {
      err(`Week ${week.week} derived minutes/IDs differ from its activities`);
    }
    totalMinutes += minutes;
    if (index < 12) first12Minutes += minutes;
    for (const activity of activities) {
      if (!Number.isInteger(activity.minutes) || activity.minutes < 1) {
        err(`Week ${week.week} has invalid duration for ${activity.refId}`);
      }
      if (activity.kind === 'review') continue;
      const node = activity.kind === 'lesson' ? graphLessonsMap.get(activity.refId)
        : activity.kind === 'assessment' ? graphAssessmentsMap.get(activity.refId)
        : activity.kind === 'project' ? graphProjectsMap.get(activity.refId) : undefined;
      if (!node) err(`Week ${week.week} has unknown ${activity.kind} activity ${activity.refId}`);
      const span = scheduled.get(activity.refId) ?? { first: order, last: order, minutes: 0, count: 0 };
      span.last = order++;
      span.minutes += activity.minutes;
      span.count += 1;
      scheduled.set(activity.refId, span);
      if (activity.refId === 'proj-1-image-classifier') classifierFinishWeek = week.week;
      if (activity.refId === 'assess-p06-mastery') cvGateWeek = week.week;
    }
  }
  if (first12Minutes > 5040 || weekly.weeklyCeilingMinutes !== 420 || weekly.core12WeekMaxMinutes !== 5040 ||
      weekly.coreWeeksCount !== 12 || weekly.totalWeeks !== weeks.length ||
      weekly.core12WeekPlannedMinutes !== first12Minutes || weekly.totalPlannedMinutes !== totalMinutes) {
    err('WEEKLY_PLAN.json aggregate totals/ceilings do not match scheduled activities');
  }

  const optionalExtIds = new Set(graph?.optionalExtensionNodeIds ?? []);
  const daWeekly = readJson('content/curriculum/DA_WEEKLY_PLAN.json');
  const daScheduled = new Map();
  if (daWeekly) {
    let daOrder = 0;
    let daTotal = 0;
    for (const [dIdx, dWeek] of (daWeekly.weeks ?? []).entries()) {
      const dActs = dWeek.activities ?? [];
      const dMin = dActs.reduce((s, a) => s + a.minutes, 0);
      const dRev = dActs.filter((a) => a.kind === 'review').reduce((s, a) => s + a.minutes, 0);
      if (dWeek.week !== dIdx + 1 || dMin > 420 || dRev < 25 || dWeek.totalMinutes !== dMin) {
        err(`DA_WEEKLY_PLAN.json week ${dWeek.week} violates 420m ceiling or 25m review minimum`);
      }
      daTotal += dMin;
      for (const act of dActs) {
        if (act.kind === 'review') continue;
        const dNode = act.kind === 'lesson' ? graphLessonsMap.get(act.refId)
          : act.kind === 'assessment' ? graphAssessmentsMap.get(act.refId)
          : act.kind === 'project' ? graphProjectsMap.get(act.refId) : undefined;
        if (!dNode) err(`DA_WEEKLY_PLAN.json week ${dWeek.week} references unknown ${act.refId}`);
        const dSpan = daScheduled.get(act.refId) ?? { first: daOrder, last: daOrder, minutes: 0, count: 0 };
        dSpan.last = daOrder++;
        dSpan.minutes += act.minutes;
        dSpan.count += 1;
        daScheduled.set(act.refId, dSpan);
      }
    }
    if (daWeekly.totalPlannedMinutes !== daTotal || daWeekly.totalWeeks !== (daWeekly.weeks ?? []).length) {
      err('DA_WEEKLY_PLAN.json aggregate totals do not match activities');
    }
  }

  for (const node of [...graphLessonsMap.values(), ...graphAssessmentsMap.values(), ...graphProjectsMap.values()]) {
    if (node.phaseId === 'track-da') {
      const dSpan = daScheduled.get(node.id);
      if (!dSpan || dSpan.minutes !== node.estMinutes) {
        err(`DA_WEEKLY_PLAN.json minutes for ${node.id} (${dSpan?.minutes ?? 'missing'}) != ${node.estMinutes}`);
        continue;
      }
      if (!graphProjectsMap.has(node.id) && dSpan.count !== 1) {
        err(`Expected one DA scheduled occurrence of ${node.id}, found ${dSpan.count}`);
      }
      for (const id of node.prerequisites) {
        const prereqSpan = daScheduled.get(id);
        if (!prereqSpan || prereqSpan.last >= dSpan.first) {
          err(`DA prerequisite ${id} must finish before ${node.id} in DA_WEEKLY_PLAN.json`);
        }
      }
      continue;
    }
    if (optionalExtIds.has(node.id)) {
      for (const id of node.prerequisites) {
        if (!scheduled.has(id) && !optionalExtIds.has(id)) {
          err(`Optional extension ${node.id} has unscheduled prerequisite ${id}`);
        }
      }
      continue;
    }
    const span = scheduled.get(node.id);
    if (!span || span.minutes !== node.estMinutes) {
      err(`Scheduled minutes for ${node.id} (${span?.minutes ?? 'missing'}) do not match its ${node.estMinutes}-minute estimate`);
      continue;
    }
    if (!graphProjectsMap.has(node.id) && span.count !== 1) {
      err(`Expected one scheduled occurrence of ${node.id}, found ${span.count}`);
    }
    for (const id of node.prerequisites) {
      const prerequisite = scheduled.get(id);
      if (!prerequisite || prerequisite.last >= span.first) {
        err(`Prerequisite ${id} must finish before the first scheduled activity for ${node.id}`);
      }
    }
  }

  const doc = fs.readFileSync(path.join(ROOT, 'docs/research/CURRICULUM_SPEC.md'), 'utf8');
  const checkedRows = [
    `| Tổng phút tuần 1–12 | ${first12Minutes} |`,
    `| Tổng phút toàn lịch | ${totalMinutes} |`,
    `| Tuần hoàn tất Image Classifier | ${classifierFinishWeek} |`,
    `| Tuần đánh giá Computer Vision | ${cvGateWeek} |`,
  ];
  for (const row of checkedRows) {
    if (!doc.includes(row)) err(`CURRICULUM_SPEC.md is out of date, expected ${row}`);
  }
}

const evidenceIndex = readJson(evidenceIndexPath);
if (evidenceIndex && JSON.stringify(evidenceIndex) !== JSON.stringify(buildEvidenceIndex(ROOT))) {
  err(`${evidenceIndexPath} is stale. Run node scripts/validate-content/evidence-index.mjs to regenerate it.`);
}
if (evidenceIndex) {
  for (const assessment of graphAssessmentsMap.values()) {
    if (assessment.id !== 'assess-diag-00' && !evidenceIndex.assessments[assessment.id]) {
      err(`Missing assessment grading rules for ${assessment.id} in ${evidenceIndexPath}`);
    }
  }
}

// --- Rule 7: SOURCE_CATALOG.json ---
const sourcesJson = readJson('content/resources/SOURCE_CATALOG.json');
const validSourceIds = new Set();
if (sourcesJson) {
  if (!Array.isArray(sourcesJson.sources) || sourcesJson.sources.length < 30) {
    err('SOURCE_CATALOG.json has fewer than 30 entries');
  }
  for (const s of sourcesJson.sources ?? []) {
    if (validSourceIds.has(s.id)) err(`Duplicate source ID in SOURCE_CATALOG.json: ${s.id}`);
    validSourceIds.add(s.id);
    if (s.httpStatus !== 200) {
      err(`Source ${s.id} does not have httpStatus === 200 (got ${s.httpStatus})`);
    }
  }
}

// --- Rule 13: CAREER_SKILL_MATRIX.json cross-references ---
const career = readJson('content/career/CAREER_SKILL_MATRIX.json');
if (career && graph) {
  for (const track of career.tracks ?? []) {
    for (const req of track.requirements ?? []) {
      for (const sid of req.skillIds ?? []) {
        if (!graphSkillsSet.has(sid)) {
          err(`CAREER_SKILL_MATRIX.json ${req.id} references unknown skillId ${sid}`);
        }
      }
      for (const lid of req.lessonIds ?? []) {
        if (!graphLessonsMap.has(lid)) {
          err(`CAREER_SKILL_MATRIX.json ${req.id} references unknown lessonId ${lid}`);
        }
      }
      for (const aid of req.assessmentIds ?? []) {
        if (!graphAssessmentsMap.has(aid)) {
          err(`CAREER_SKILL_MATRIX.json ${req.id} references unknown assessmentId ${aid}`);
        }
      }
      for (const pid of req.projectIds ?? []) {
        if (!graphProjectsMap.has(pid)) {
          err(`CAREER_SKILL_MATRIX.json ${req.id} references unknown projectId ${pid}`);
        }
      }
    }
  }
}

// --- Rule 8: Combined Glossary entries ---
const glossaryDir = path.join(ROOT, 'content', 'glossary');
const glossaryTermsMap = new Map();
if (!fs.existsSync(glossaryDir)) {
  err('Missing content/glossary/ directory');
} else {
  const gFiles = fs.readdirSync(glossaryDir).filter((f) => f.endsWith('.json')).sort();
  if (gFiles.length === 0) err('No JSON files in content/glossary/');
  for (const gf of gFiles) {
    const parsed = readJson(path.join('content/glossary', gf));
    if (!parsed || !Array.isArray(parsed.entries)) {
      err(`Glossary file content/glossary/${gf} missing entries array`);
      continue;
    }
    for (const entry of parsed.entries) {
      if (!entry.id || !entry.termEn || !entry.termVi || !entry.category || !entry.definitionVi) {
        err(`Glossary entry incomplete in ${gf}: ${entry?.id ?? 'unknown'}`);
        continue;
      }
      if (!PHASE02_ONLY) {
        if (entry.translationStatus === 'HUMAN_REVIEWED') {
          err(`Glossary ${entry.id} falsely claims HUMAN_REVIEWED`);
        } else if (!VALID_TRANSLATION_STATUS.has(entry.translationStatus)) {
          err(`Glossary ${entry.id} (${gf}) missing/invalid translationStatus: ${entry.translationStatus}`);
        }
      }
      if (glossaryTermsMap.has(entry.id)) {
        err(`Duplicate glossary term ID ${entry.id} in content/glossary/${gf}`);
      }
      glossaryTermsMap.set(entry.id, entry);
      scanPlaceholders(entry, `content/glossary/${gf}#${entry.id}`);
    }
  }
}
const minGlossary = PHASE02_ONLY ? 40 : 100;
if (glossaryTermsMap.size < minGlossary) {
  err(
    `Combined glossary count is ${glossaryTermsMap.size}, expected at least ${minGlossary} entries${PHASE02_ONLY ? ' (phase02-only mode)' : ''}.`,
  );
}

// --- Rule 9 & 10: Exercises discovery & strict validation ---
const exercisesDir = path.join(ROOT, 'content', 'exercises');
const exercisesMap = new Map();
const exercisesByLesson = new Map();
if (!fs.existsSync(exercisesDir)) {
  err('Missing content/exercises/ directory');
} else {
  const exFiles = fs.readdirSync(exercisesDir).filter((f) => f.endsWith('.json')).sort();
  if (exFiles.length === 0) err('No exercise JSON files in content/exercises/');
  for (const ef of exFiles) {
    const rel = path.join('content/exercises', ef);
    const parsed = readJson(rel);
    if (!parsed || !Array.isArray(parsed.exercises)) {
      err(`${rel} missing exercises array`);
      continue;
    }
    for (const ex of parsed.exercises) {
      if (!ex?.id) {
        err(`Exercise missing id in ${rel}`);
        continue;
      }
      if (exercisesMap.has(ex.id)) {
        err(`Duplicate exercise ID ${ex.id} across exercise files (seen again in ${ef})`);
        continue;
      }
      exercisesMap.set(ex.id, ex);
      if (!exercisesByLesson.has(ex.lessonId)) exercisesByLesson.set(ex.lessonId, []);
      exercisesByLesson.get(ex.lessonId).push(ex.id);

      if (!graphLessonsMap.has(ex.lessonId)) {
        err(`Exercise ${ex.id} (${ef}) references unknown lessonId ${ex.lessonId}`);
      }
      if (!Array.isArray(ex.skillIds) || ex.skillIds.length === 0) {
        err(`Exercise ${ex.id} missing skillIds`);
      } else {
        for (const sid of ex.skillIds) {
          if (!graphSkillsSet.has(sid)) {
            err(`Exercise ${ex.id} references unknown skillId ${sid}`);
          }
        }
      }
      if (!VALID_EXERCISE_LEVELS.has(ex.level)) {
        err(`Exercise ${ex.id} invalid level ${ex.level}`);
      }
      if (!VALID_EXERCISE_MODALITIES.has(ex.modality)) {
        err(`Exercise ${ex.id} invalid modality ${ex.modality}`);
      }
      if (!VALID_RUNTIMES.has(ex.executionRuntime)) {
        err(`Exercise ${ex.id} invalid executionRuntime ${ex.executionRuntime}`);
      }
      if (!ex.titleVi || !ex.promptMarkdownVi || !ex.referenceSolution || !ex.explanationVi) {
        err(`Exercise ${ex.id} missing required text/solution fields`);
      }
      if (!PHASE02_ONLY) {
        if (ex.translationStatus === 'HUMAN_REVIEWED') {
          err(`Exercise ${ex.id} falsely claims HUMAN_REVIEWED`);
        } else if (!VALID_TRANSLATION_STATUS.has(ex.translationStatus)) {
          err(`Exercise ${ex.id} (${ef}) missing/invalid translationStatus: ${ex.translationStatus}`);
        }
      }
      if (!Array.isArray(ex.hints) || ex.hints.length !== 6) {
        err(`Exercise ${ex.id} must have exactly 6 hint levels (got ${ex.hints?.length ?? 0})`);
      } else {
        const isPhase02Ex = ef === 'phase-00-02.json' || ef === 'phase-01-vertical.json';
        const uniqueHints = new Set();
        const refBodyLines = String(ex.referenceSolution ?? '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length >= 18 && !/^(import |from |def |class |#)/.test(l));

        ex.hints.forEach((h, idx) => {
          if (h.level !== idx + 1 || !h.labelVi || !h.contentVi) {
            err(`Exercise ${ex.id} hint[${idx}] invalid level/labelVi/contentVi`);
          } else if (!PHASE02_ONLY || isPhase02Ex) {
            const normHint = String(h.contentVi).trim();
            uniqueHints.add(normHint);
            if (/(?:^|\r?\n)`(?!``)python\b/.test(normHint)) {
              err(
                `Exercise ${ex.id} hint L${idx + 1} uses single-backtick \`python instead of fenced \`\`\`python block`,
              );
            }
            const maxSpoilerIdx = CHOICE_MODALITIES.has(ex.modality) ? 4 : 3;
            if (idx <= maxSpoilerIdx && CHOICE_SPOILER_RE.test(normHint)) {
              err(`Exercise ${ex.id} hint L${idx + 1} leaks option index (${normHint})`);
            }
            if (idx === 3) {
              const refNormFull = String(ex.referenceSolution ?? '').replace(/\s+/g, ' ').trim();
              const hintNormFull = normHint.replace(/\s+/g, ' ').trim();
              if (
                L4_CODE_SPOILER_RE.test(normHint) ||
                (CODING_MODALITIES.has(ex.modality) &&
                  refNormFull.length > 0 &&
                  hintNormFull.includes(refNormFull))
              ) {
                err(`Exercise ${ex.id} hint L4 leaks verbatim Python solution code`);
              }
            }
            if (idx === 4 && CODING_MODALITIES.has(ex.modality)) {
              const l5Match = normHint.match(/```(?:python)?\r?\n([\s\S]*?)```/);
              const l5CodeNorm = (l5Match ? l5Match[1] : normHint).replace(/\s+/g, ' ').trim();
              const refNormFull = String(ex.referenceSolution ?? '').replace(/\s+/g, ' ').trim();
              const missingBlank = !normHint.includes('___');
              const leaksFullRef = refNormFull.length > 0 && l5CodeNorm === refNormFull;
              if (missingBlank || leaksFullRef) {
                err(`Exercise ${ex.id} hint L5 leaks solution body without ___ placeholder`);
              }
              if (L5_SPACED_OPERATOR_RE.test(normHint)) {
                err(`Exercise ${ex.id} hint L5 has corrupted spaced operator (${normHint.match(L5_SPACED_OPERATOR_RE)?.[0]})`);
              }
              if (!hasBalancedDelimitersInCodeBlock(normHint)) {
                err(`Exercise ${ex.id} hint L5 has unbalanced parentheses/brackets in Python code block`);
              }
              if (ex.modality === 'FILL_BLANK' && typeof ex.starterCode === 'string') {
                const starterBlanks = (ex.starterCode.match(/___/g) ?? []).length;
                const l5Fence = normHint.match(/```(?:python)?\r?\n([\s\S]*?)```/);
                const l5Target = l5Fence ? l5Fence[1] : normHint;
                const l5Blanks = (l5Target.match(/___/g) ?? []).length;
                if (starterBlanks > 0 && l5Blanks > starterBlanks) {
                  err(`Exercise ${ex.id} FILL_BLANK hint L5 has more blanks (${l5Blanks}) than starterCode (${starterBlanks})`);
                }
              }
            }
            if (idx === 5 && CODING_MODALITIES.has(ex.modality)) {
              const l6Match = normHint.match(/```python\r?\n([\s\S]*?)```/);
              const l6Code = (l6Match ? l6Match[1] : normHint).replace(/\s+/g, ' ').trim();
              const refNorm = String(ex.referenceSolution ?? '').replace(/\s+/g, ' ').trim();
              if (l6Code !== refNorm) {
                err(`Exercise ${ex.id} hint L6 code does not match referenceSolution`);
              }
            }
          }
        });
        if ((!PHASE02_ONLY || isPhase02Ex) && uniqueHints.size !== 6) {
          err(`Exercise ${ex.id} has duplicate hints (${uniqueHints.size}/6 unique)`);
        }
      }
      if (CODING_MODALITIES.has(ex.modality)) {
        if (
          !PHASE02_ONLY &&
          (!Array.isArray(ex.negativeMutants) || ex.negativeMutants.length === 0)
        ) {
          err(`Coding exercise ${ex.id} (${ef}) must define at least 1 negativeMutant`);
        }
      }
      if (ex.negativeMutants !== undefined) {
        if (
          !Array.isArray(ex.negativeMutants) ||
          ex.negativeMutants.some((m) => typeof m !== 'string' || m.trim().length === 0)
        ) {
          err(`Exercise ${ex.id} negativeMutants must be an array of non-empty strings`);
        } else if (CODING_MODALITIES.has(ex.modality)) {
          const publicRefDefs = extractTopLevelPythonDefs(ex.referenceSolution, false).filter(
            (name) => !name.startsWith('_'),
          );
          const starterClasses = extractTopLevelPythonDefs(ex.starterCode ?? '', true);
          const requiredDefs = [...new Set([...publicRefDefs, ...starterClasses])];
          ex.negativeMutants.forEach((mut, mIdx) => {
            const mutDefs = new Set(extractTopLevelPythonDefs(mut, false));
            const missingDefs = requiredDefs.filter((d) => !mutDefs.has(d));
            if (missingDefs.length > 0) {
              err(
                `Exercise ${ex.id} negativeMutants[${mIdx}] missing required definition(s): ${missingDefs.join(', ')}`,
              );
            }
          });
        }
      }
      if (CODING_MODALITIES.has(ex.modality)) {
        if (!Array.isArray(ex.testCases) || ex.testCases.length < 1) {
          err(`Coding exercise ${ex.id} (${ex.modality}) must define at least 1 testCase`);
        }
        if (typeof ex.starterCode !== 'string' || ex.starterCode.trim().length === 0) {
          err(`Coding exercise ${ex.id} (${ex.modality}) must provide non-empty starterCode`);
        } else if (ex.starterCode.trim() === ex.referenceSolution.trim()) {
          err(`Coding exercise ${ex.id} has identical starterCode and referenceSolution (no work left for learner)`);
        }
      }
      if (CHOICE_MODALITIES.has(ex.modality)) {
        if (!Array.isArray(ex.optionsVi) || ex.optionsVi.length < 2) {
          err(`Choice exercise ${ex.id} (${ex.modality}) must provide >= 2 optionsVi`);
        } else if (
          typeof ex.correctOptionIndex !== 'number' ||
          ex.correctOptionIndex < 0 ||
          ex.correctOptionIndex >= ex.optionsVi.length
        ) {
          err(`Choice exercise ${ex.id} invalid correctOptionIndex ${ex.correctOptionIndex}`);
        } else {
          if (!singleChoiceBanks.exercisesByFile.has(ef)) {
            singleChoiceBanks.exercisesByFile.set(ef, []);
          }
          recordChoiceIndex(singleChoiceBanks.exercisesByFile.get(ef), ex.correctOptionIndex);
          recordChoiceIndex(singleChoiceBanks.exercisesAll, ex.correctOptionIndex);
        }
      }
      checkMarkdownTablePipes(ex.promptMarkdownVi, `${rel}#${ex.id}.promptMarkdownVi`);
      checkMarkdownTablePipes(ex.explanationVi, `${rel}#${ex.id}.explanationVi`);
      (ex.optionsVi ?? []).forEach((opt, optIdx) =>
        checkMarkdownTablePipes(opt, `${rel}#${ex.id}.optionsVi[${optIdx}]`),
      );
      (ex.hints ?? []).forEach((h, hIdx) =>
        checkMarkdownTablePipes(h?.contentVi, `${rel}#${ex.id}.hints[${hIdx}].contentVi`),
      );
      scanPlaceholders(ex, `${rel}#${ex.id}`);
    }
  }
}

// --- Rule 1, 2, 4, 5, 6, 7, 8, 9: Lessons discovery & 27-point validation ---
const lessonsRoot = path.join(ROOT, 'content', 'lessons');
const authoredLessons = new Map();
const validLessonIds = new Set(graphLessonsMap.keys());
const validExerciseIds = new Set(exercisesMap.keys());

if (!fs.existsSync(lessonsRoot)) {
  err('Missing content/lessons/ directory');
} else {
  for (const sub of fs.readdirSync(lessonsRoot, { withFileTypes: true })) {
    if (!sub.isDirectory()) continue;
    const subDir = path.join(lessonsRoot, sub.name);
    for (const file of fs.readdirSync(subDir).filter((f) => f.endsWith('.json')).sort()) {
      const rel = path.join('content/lessons', sub.name, file);
      const lesson = readJson(rel);
      if (!lesson) continue;
      if (!lesson.id) {
        err(`Lesson file ${rel} missing id`);
        continue;
      }
      if (authoredLessons.has(lesson.id)) {
        err(`Duplicate lesson ID ${lesson.id} found in ${rel}`);
        continue;
      }
      authoredLessons.set(lesson.id, { rel, lesson });
    }
  }
}

// Check coverage vs CURRICULUM_GRAPH.json
if (PHASE02_ONLY) {
  for (const [id, gNode] of graphLessonsMap.entries()) {
    if (['phase-00', 'phase-01', 'phase-02'].includes(gNode.phaseId) && !authoredLessons.has(id)) {
      err(`Phase 0-2 lesson missing on disk: ${id} (${gNode.phaseId})`);
    }
  }
} else {
  for (const id of graphLessonsMap.keys()) {
    if (!authoredLessons.has(id)) {
      err(`Lesson missing on disk (required in full M3 check): ${id}`);
    }
  }
}
for (const [id, entry] of authoredLessons.entries()) {
  if (!graphLessonsMap.has(id)) {
    err(`Authored lesson ${id} (${entry.rel}) is not declared in CURRICULUM_GRAPH.json`);
  }
}

const REQUIRED_LESSON_STRING_FIELDS = [
  'id',
  'phaseId',
  'moduleId',
  'titleVi',
  'titleEn',
  'translationStatus',
  'whyItMattersVi',
  'careerRelevanceVi',
  'quickRecallVi',
  'everydayAnalogyVi',
  'technicalDefinitionVi',
  'stepByStepExplanationMarkdownVi',
  'workedExampleMarkdownVi',
  'debuggingInstructionsVi',
  'guidedPracticeExerciseId',
  'masteryGateRuleVi',
  'recommendedReviewActivityVi',
];

const REQUIRED_LESSON_ARRAY_FIELDS = [
  'skillIds',
  'learningObjectivesVi',
  'commonMisconceptionsVi',
  'commonErrorsVi',
  'independentPracticeExerciseIds',
  'quizChecks',
  'vocabularyKeys',
  'sourceIds',
];

for (const [id, { rel, lesson }] of authoredLessons.entries()) {
  const gNode = graphLessonsMap.get(id);

  for (const field of REQUIRED_LESSON_STRING_FIELDS) {
    if (typeof lesson[field] !== 'string' || lesson[field].trim().length === 0) {
      err(`Lesson ${rel} missing or empty string field: ${field}`);
    }
  }
  for (const field of REQUIRED_LESSON_ARRAY_FIELDS) {
    if (!Array.isArray(lesson[field]) || lesson[field].length === 0) {
      err(`Lesson ${rel} missing or empty array field: ${field}`);
    }
  }
  if (!Array.isArray(lesson.prerequisites)) {
    err(`Lesson ${rel} prerequisites must be an array`);
  }
  if (typeof lesson.estMinutes !== 'number' || lesson.estMinutes <= 0) {
    err(`Lesson ${rel} estMinutes must be positive number`);
  }
  if (!VALID_RUNTIMES.has(lesson.executionRuntime)) {
    err(`Lesson ${rel} invalid executionRuntime ${lesson.executionRuntime}`);
  }

  // Rule 5: Honest translationStatus
  if (lesson.translationStatus === 'HUMAN_REVIEWED') {
    err(`Lesson ${rel} falsely claims HUMAN_REVIEWED without verified human sign-off`);
  } else if (!VALID_TRANSLATION_STATUS.has(lesson.translationStatus)) {
    err(`Lesson ${rel} invalid translationStatus: ${lesson.translationStatus}`);
  }

  // Rule 2: Metadata parity with CURRICULUM_GRAPH.json
  if (gNode) {
    if (lesson.phaseId !== gNode.phaseId) {
      err(`Lesson ${rel} phaseId (${lesson.phaseId}) != CURRICULUM_GRAPH (${gNode.phaseId})`);
    }
    if (lesson.moduleId !== gNode.moduleId) {
      err(`Lesson ${rel} moduleId (${lesson.moduleId}) != CURRICULUM_GRAPH (${gNode.moduleId})`);
    }
    if (lesson.titleVi !== gNode.titleVi) {
      err(`Lesson ${rel} titleVi mismatch with CURRICULUM_GRAPH`);
    }
    if (lesson.titleEn !== gNode.titleEn) {
      err(`Lesson ${rel} titleEn mismatch with CURRICULUM_GRAPH`);
    }
    if (lesson.estMinutes !== gNode.estMinutes) {
      err(`Lesson ${rel} estMinutes (${lesson.estMinutes}) != CURRICULUM_GRAPH (${gNode.estMinutes})`);
    }
    if (lesson.executionRuntime !== gNode.executionRuntime) {
      err(`Lesson ${rel} executionRuntime (${lesson.executionRuntime}) != CURRICULUM_GRAPH (${gNode.executionRuntime})`);
    }
    if (!sameStringSet(lesson.skillIds ?? [], gNode.skillIds ?? [])) {
      err(`Lesson ${rel} skillIds mismatch with CURRICULUM_GRAPH`);
    }
    if (!sameStringSet(lesson.prerequisites ?? [], gNode.prerequisites ?? [])) {
      err(`Lesson ${rel} prerequisites mismatch with CURRICULUM_GRAPH`);
    }
  }

  // runnableCodeExample checks
  const rce = lesson.runnableCodeExample;
  if (!rce || typeof rce !== 'object') {
    err(`Lesson ${rel} missing runnableCodeExample`);
  } else {
    if (!rce.titleVi || !rce.language || !rce.code) {
      err(`Lesson ${rel} runnableCodeExample missing titleVi/language/code`);
    }
    if (!Array.isArray(rce.lineExplanationsVi) || rce.lineExplanationsVi.length === 0) {
      err(`Lesson ${rel} runnableCodeExample missing lineExplanationsVi`);
    }
    if (typeof rce.expectedOutput !== 'string') {
      err(`Lesson ${rel} runnableCodeExample.expectedOutput must be string`);
    }
  }

  // quizChecks checks
  if (Array.isArray(lesson.quizChecks)) {
    const qcIds = new Set();
    for (const qc of lesson.quizChecks) {
      if (!qc.id || !qc.questionVi || !Array.isArray(qc.optionsVi) || qc.optionsVi.length < 2 || !qc.explanationVi) {
        err(`Lesson ${rel} quizCheck invalid: ${qc?.id ?? 'unknown'}`);
      } else if (
        typeof qc.correctIndex !== 'number' ||
        qc.correctIndex < 0 ||
        qc.correctIndex >= qc.optionsVi.length
      ) {
        err(`Lesson ${rel} quizCheck ${qc.id} has out-of-range correctIndex ${qc.correctIndex}`);
      } else {
        recordChoiceIndex(singleChoiceBanks.quizChecksAll, qc.correctIndex);
        if (['phase-00', 'phase-01', 'phase-02'].includes(lesson.phaseId)) {
          recordChoiceIndex(singleChoiceBanks.quizChecksPhase02, qc.correctIndex);
        }
      }
      if (qc?.id) {
        if (qcIds.has(qc.id)) err(`Lesson ${rel} duplicate quizCheck id ${qc.id}`);
        qcIds.add(qc.id);
      }
    }
  }

  // sourceIds & vocabularyKeys cross-checks
  for (const sid of lesson.sourceIds ?? []) {
    if (!validSourceIds.has(sid)) {
      err(`Lesson ${rel} references unknown sourceId ${sid}`);
    }
  }
  for (const vk of lesson.vocabularyKeys ?? []) {
    if (!glossaryTermsMap.has(vk)) {
      err(`Lesson ${rel} references unknown vocabularyKey ${vk} (missing across content/glossary/*.json)`);
    }
  }

  // Scan all lesson fields for invalid lab-XX-* IDs (even outside /labs/... links)
  const rawLessonJson = JSON.stringify(lesson);
  for (const labMatch of rawLessonJson.matchAll(/\blab-\d{2}-[a-z0-9-]+\b/gi)) {
    const labRef = labMatch[0].toLowerCase();
    if (validLabIds.size > 0 && !validLabIds.has(labRef)) {
      err(`Lesson ${rel} references non-existent lab ID "${labMatch[0]}"`);
    }
  }

  // Exercise references from lesson
  if (lesson.guidedPracticeExerciseId) {
    const ex = exercisesMap.get(lesson.guidedPracticeExerciseId);
    if (!ex) {
      err(`Lesson ${rel} guidedPracticeExerciseId ${lesson.guidedPracticeExerciseId} does not exist`);
    } else if (ex.lessonId !== lesson.id) {
      err(`Lesson ${rel} guidedPracticeExerciseId ${ex.id} belongs to ${ex.lessonId}, expected ${lesson.id}`);
    }
  }
  for (const exId of lesson.independentPracticeExerciseIds ?? []) {
    if (exId === lesson.guidedPracticeExerciseId) {
      err(`Lesson ${rel} repeats ${exId} in both guided and independent exercise lists`);
    }
    const ex = exercisesMap.get(exId);
    if (!ex) {
      err(`Lesson ${rel} independentPracticeExerciseId ${exId} does not exist`);
    } else if (ex.lessonId !== lesson.id) {
      err(`Lesson ${rel} independentPracticeExerciseId ${ex.id} belongs to ${ex.lessonId}, expected ${lesson.id}`);
    }
  }

  checkInternalLinks(lesson.stepByStepExplanationMarkdownVi, `${rel}.stepByStep`, validLessonIds, validExerciseIds);
  checkInternalLinks(lesson.workedExampleMarkdownVi, `${rel}.workedExample`, validLessonIds, validExerciseIds);
  checkInternalLinks(lesson.recommendedReviewActivityVi, `${rel}.recommendedReviewActivityVi`, validLessonIds, validExerciseIds);
  if (!PHASE02_ONLY || ['phase-00', 'phase-01', 'phase-02'].includes(lesson.phaseId)) {
    checkKatexAsciiText(lesson.technicalDefinitionVi, `${rel}.technicalDefinitionVi`);
    checkKatexAsciiText(lesson.stepByStepExplanationMarkdownVi, `${rel}.stepByStep`);
    checkKatexAsciiText(lesson.workedExampleMarkdownVi, `${rel}.workedExample`);
  }
  for (const mdField of [
    'technicalDefinitionVi',
    'stepByStepExplanationMarkdownVi',
    'workedExampleMarkdownVi',
    'whyItMattersVi',
    'careerRelevanceVi',
    'quickRecallVi',
    'everydayAnalogyVi',
    'debuggingInstructionsVi',
    'recommendedReviewActivityVi',
    'diagramMermaidOrSvgNote',
  ]) {
    checkMarkdownTablePipes(lesson[mdField], `${rel}.${mdField}`);
  }
  for (const arrField of ['learningObjectivesVi', 'commonMisconceptionsVi', 'commonErrorsVi']) {
    (lesson[arrField] ?? []).forEach((item, idx) =>
      checkMarkdownTablePipes(item, `${rel}.${arrField}[${idx}]`),
    );
  }
  (lesson.quizChecks ?? []).forEach((qc, qcIdx) => {
    checkMarkdownTablePipes(qc?.questionVi, `${rel}.quizChecks[${qcIdx}].questionVi`);
    (qc?.optionsVi ?? []).forEach((opt, optIdx) =>
      checkMarkdownTablePipes(opt, `${rel}.quizChecks[${qcIdx}].optionsVi[${optIdx}]`),
    );
    checkMarkdownTablePipes(qc?.explanationVi, `${rel}.quizChecks[${qcIdx}].explanationVi`);
  });
  scanPlaceholders(lesson, rel);
}

// --- Rule 9b: Variant graph integrity, 100% lesson variant coverage & >=3 testCases for coding ---
for (const [exId, ex] of exercisesMap.entries()) {
  if (CODING_MODALITIES.has(ex.modality) && !PHASE02_ONLY) {
    if (!Array.isArray(ex.testCases) || ex.testCases.length < 3) {
      err(`Coding exercise ${exId} must define at least 3 semantically distinct testCases (got ${ex.testCases?.length ?? 0})`);
    }
  }
  if (ex.variantOfExerciseId) {
    if (ex.variantOfExerciseId === exId) {
      err(`Variant exercise ${exId} cannot reference itself in variantOfExerciseId`);
    }
    const baseEx = exercisesMap.get(ex.variantOfExerciseId);
    if (!baseEx) {
      err(`Variant exercise ${exId} references non-existent variantOfExerciseId ${ex.variantOfExerciseId}`);
    } else {
      if (baseEx.lessonId !== ex.lessonId) {
        err(`Variant exercise ${exId} (${ex.lessonId}) must belong to same lesson as ${baseEx.id} (${baseEx.lessonId})`);
      }
      if (baseEx.variantOfExerciseId) {
        err(`Variant exercise ${exId} points to another variant ${baseEx.id} (chained/cyclic variants forbidden)`);
      }
      const normA = String(ex.referenceSolution ?? '').replace(/\s+/g, ' ').trim();
      const normB = String(baseEx.referenceSolution ?? '').replace(/\s+/g, ' ').trim();
      if (normA === normB) {
        err(`Variant exercise ${exId} has identical referenceSolution to base exercise ${baseEx.id}`);
      }
    }
  }
}
if (!PHASE02_ONLY) {
  for (const [lid] of authoredLessons.entries()) {
    const lExIds = exercisesByLesson.get(lid) ?? [];
    const hasVariant = lExIds.some((eid) => Boolean(exercisesMap.get(eid)?.variantOfExerciseId));
    if (!hasVariant) {
      err(`Lesson ${lid} lacks an independent variant recovery exercise (variantOfExerciseId)`);
    }
  }
}

// Also check internal links in exercises
for (const [exId, ex] of exercisesMap.entries()) {
  checkInternalLinks(ex.promptMarkdownVi, `exercise#${exId}.prompt`, validLessonIds, validExerciseIds);
}

// --- Rule 10 (assessments): Discover all content/assessments/*.json ---
const assessDir = path.join(ROOT, 'content', 'assessments');
const assessmentsMap = new Map();
if (!fs.existsSync(assessDir)) {
  err('Missing content/assessments/ directory');
} else {
  const aFiles = fs.readdirSync(assessDir).filter((f) => f.endsWith('.json')).sort((a, b) => {
    if (a === 'ASSESSMENTS.json') return -1;
    if (b === 'ASSESSMENTS.json') return 1;
    return a.localeCompare(b);
  });
  for (const af of aFiles) {
    const rel = path.join('content/assessments', af);
    const parsed = readJson(rel);
    if (!parsed || !Array.isArray(parsed.assessments)) {
      err(`${rel} missing assessments array`);
      continue;
    }
    for (const a of parsed.assessments) {
      if (!a?.id) {
        err(`Assessment missing id in ${rel}`);
        continue;
      }
      if (assessmentsMap.has(a.id)) {
        err(`Duplicate assessment ID ${a.id} in ${rel}`);
        continue;
      }
      assessmentsMap.set(a.id, a);
      if (!Array.isArray(a.questions) || a.questions.length < 3) {
        err(`Assessment ${a.id} (${af}) must have at least 3 questions`);
      }
      const qIds = new Set();
      for (const q of a.questions ?? []) {
        if (!q.id || !q.domain || !VALID_ASSESSMENT_TYPES.has(q.type) || !q.promptMarkdownVi || !q.explanationVi) {
          err(`Assessment ${a.id} question invalid: ${q?.id ?? 'unknown'}`);
          continue;
        }
        if (qIds.has(q.id)) err(`Assessment ${a.id} duplicate question id ${q.id}`);
        qIds.add(q.id);
        if (q.type === 'SINGLE_CHOICE') {
          if (!Array.isArray(q.optionsVi) || q.optionsVi.length < 2 || typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex >= q.optionsVi.length) {
            err(`Assessment ${a.id} SINGLE_CHOICE ${q.id} invalid optionsVi/correctIndex`);
          } else {
            if (!singleChoiceBanks.assessmentsByFile.has(af)) {
              singleChoiceBanks.assessmentsByFile.set(af, []);
            }
            recordChoiceIndex(singleChoiceBanks.assessmentsByFile.get(af), q.correctIndex);
            recordChoiceIndex(singleChoiceBanks.assessmentsAll, q.correctIndex);
          }
        } else if (q.type === 'MULTI_SELECT') {
          if (!Array.isArray(q.optionsVi) || q.optionsVi.length < 2 || !Array.isArray(q.correctIndices) || q.correctIndices.length === 0) {
            err(`Assessment ${a.id} MULTI_SELECT ${q.id} invalid optionsVi/correctIndices`);
          }
        } else if (q.type === 'NUMERIC') {
          if (typeof q.numericAnswer !== 'number') {
            err(`Assessment ${a.id} NUMERIC ${q.id} missing numericAnswer`);
          }
        } else if (q.type === 'RUBRIC_SELF_REVIEW') {
          if (!Array.isArray(q.rubricChecklistVi) || q.rubricChecklistVi.length < 2) {
            err(`Assessment ${a.id} RUBRIC_SELF_REVIEW ${q.id} needs >= 2 checklist items`);
          }
        } else if (q.type === 'CODE_DEBUG') {
          if (!q.starterCode || !Array.isArray(q.testCases) || q.testCases.length < 1) {
            err(`Assessment ${a.id} CODE_DEBUG ${q.id} missing starterCode or testCases`);
          }
          if ((!PHASE02_ONLY || af === 'ASSESSMENTS.json') && (typeof q.referenceSolution !== 'string' || q.referenceSolution.trim().length === 0)) {
            err(`Assessment ${a.id} CODE_DEBUG ${q.id} missing referenceSolution`);
          }
        }
      }
      for (const q of a.questions ?? []) {
        checkMarkdownTablePipes(q?.promptMarkdownVi, `${rel}#${a.id}.${q?.id}.promptMarkdownVi`);
        (q?.optionsVi ?? []).forEach((opt, optIdx) =>
          checkMarkdownTablePipes(opt, `${rel}#${a.id}.${q?.id}.optionsVi[${optIdx}]`),
        );
        checkMarkdownTablePipes(q?.explanationVi, `${rel}#${a.id}.${q?.id}.explanationVi`);
      }
      scanPlaceholders(a, `${rel}#${a.id}`);
    }
  }
}

const requiredAssessments = PHASE02_ONLY
  ? ['assess-diag-00', 'assess-p01-mastery', 'assess-p02-mastery']
  : Array.from(graphAssessmentsMap.keys());

for (const aid of requiredAssessments) {
  if (!assessmentsMap.has(aid)) {
    err(`Missing required assessment implementation: ${aid}`);
  }
}

if (!PHASE02_ONLY) {
  for (const [aid, gNode] of graphAssessmentsMap.entries()) {
    const spec = assessmentsMap.get(aid);
    if (!spec) continue;
    if (spec.titleVi !== gNode.titleVi || spec.titleEn !== gNode.titleEn) {
      err(
        `Assessment title mismatch between CURRICULUM_GRAPH and spec for ${aid}: graph=(${gNode.titleVi} | ${gNode.titleEn}) vs spec=(${spec.titleVi} | ${spec.titleEn})`,
      );
    }
    if (spec.phaseId !== gNode.phaseId || spec.estMinutes !== gNode.estMinutes) {
      err(`Assessment phaseId/estMinutes mismatch for ${aid}`);
    }
  }

  const catalogById = new Map((sourcesJson?.sources ?? []).map((s) => [s.id, s]));
  for (const [lid, entry] of authoredLessons.entries()) {
    const lesson = entry.lesson;
    for (const sid of lesson.sourceIds ?? []) {
      const src = catalogById.get(sid);
      if (src && !(src.linkedLessonIds ?? []).includes(lid)) {
        err(`Asymmetric source link: lesson ${lid} lists ${sid} in sourceIds, but SOURCE_CATALOG ${sid}.linkedLessonIds omits ${lid}`);
      }
    }
  }
  for (const src of sourcesJson?.sources ?? []) {
    for (const lid of src.linkedLessonIds ?? []) {
      const entry = authoredLessons.get(lid);
      if (entry && !(entry.lesson.sourceIds ?? []).includes(src.id)) {
        err(`Asymmetric source link: SOURCE_CATALOG ${src.id} lists ${lid} in linkedLessonIds, but lesson ${lid}.sourceIds omits ${src.id}`);
      }
    }
  }
}

const diag = assessmentsMap.get('assess-diag-00');
if (diag) {
  if ((diag.questions ?? []).length < 21) {
    err(`assess-diag-00 must contain 21 items across 7 domains (found ${diag.questions?.length ?? 0})`);
  }
  const domains = new Set((diag.questions ?? []).map((q) => q.domain));
  for (const reqDomain of [
    'D1_CPP_LOGIC',
    'D2_PY_SYNTAX',
    'D3_CODE_REPAIR',
    'D4_GIT_CLI',
    'D5_MATH_AI',
    'D6_ML_HYGIENE',
    'D7_TECH_ENGLISH',
  ]) {
    if (!domains.has(reqDomain)) {
      err(`assess-diag-00 missing diagnostic domain ${reqDomain}`);
    }
  }
}

// --- Rule 11: content/english/readings.json ---
const readingsPath = 'content/english/readings.json';
const readingsFullPath = path.join(ROOT, readingsPath);
let readingCount = 0;
if (!fs.existsSync(readingsFullPath)) {
  if (!PHASE02_ONLY) {
    err(`Missing required English reading bank: ${readingsPath}`);
  } else {
    warn(`English reading bank (${readingsPath}) not present yet (owned by peer builder-content-b).`);
  }
} else {
  const readingsJson = readJson(readingsPath);
  const readings = readingsJson?.readings ?? [];
  readingCount = readings.length;
  if (readings.length < 12) {
    err(`${readingsPath} must have at least 12 weekly reading passages (found ${readings.length})`);
  }
  const seenReadingIds = new Set();
  for (const r of readings) {
    if (!r.id || !r.lessonId || !r.topicVi || !r.passageEn || !r.summaryPromptVi || !r.summaryRubricVi) {
      err(`English reading incomplete in ${readingsPath}: ${r?.id ?? 'unknown'}`);
      continue;
    }
    if (r.translationStatus === 'HUMAN_REVIEWED') {
      err(`English reading ${r.id} falsely claims HUMAN_REVIEWED`);
    } else if (!VALID_TRANSLATION_STATUS.has(r.translationStatus)) {
      err(`English reading ${r.id} missing/invalid translationStatus: ${r.translationStatus}`);
    }
    if (seenReadingIds.has(r.id)) err(`Duplicate reading id ${r.id} in ${readingsPath}`);
    seenReadingIds.add(r.id);
    if (!Number.isInteger(r.estMinutes) || r.estMinutes < 10) {
      err(`English reading ${r.id} must specify integer estMinutes >= 10 (got ${r.estMinutes})`);
    }
    if (!graphLessonsMap.has(r.lessonId)) {
      err(`English reading ${r.id} references unknown lessonId ${r.lessonId}`);
    } else if (weekly && Number.isInteger(r.week)) {
      const targetWeek = (weekly.weeks ?? []).find((w) => w.week === r.week);
      if (!targetWeek || !(targetWeek.lessonIds ?? []).includes(r.lessonId)) {
        err(`English reading ${r.id} (week=${r.week}) is not aligned with the scheduled week of ${r.lessonId}`);
      }
    }
    if (!Array.isArray(r.vocabulary) || r.vocabulary.length < 3) {
      err(`English reading ${r.id} needs >= 3 vocabulary items`);
    }
    if (!Array.isArray(r.comprehensionQuestions) || r.comprehensionQuestions.length < 2) {
      err(`English reading ${r.id} needs >= 2 comprehensionQuestions`);
    } else {
      for (const q of r.comprehensionQuestions) {
        if (!Array.isArray(q.optionsVi) || q.optionsVi.length < 2 || typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex >= q.optionsVi.length) {
          err(`English reading ${r.id} question ${q?.id} invalid optionsVi/correctIndex`);
        } else {
          recordChoiceIndex(singleChoiceBanks.readingsAll, q.correctIndex);
        }
      }
    }
    scanPlaceholders(r, `${readingsPath}#${r.id}`);
  }
  if (weekly) {
    const readingMinutesByWeek = new Map();
    for (const r of readings) {
      if (Number.isInteger(r.week) && Number.isInteger(r.estMinutes)) {
        readingMinutesByWeek.set(r.week, (readingMinutesByWeek.get(r.week) ?? 0) + r.estMinutes);
      }
    }
    for (const w of weekly.weeks ?? []) {
      const extraRead = readingMinutesByWeek.get(w.week) ?? 0;
      if (w.totalMinutes + extraRead > 420) {
        err(
          `Week ${w.week} exceeds 420-minute ceiling when accounting for paired English readings (${w.totalMinutes} + ${extraRead} = ${w.totalMinutes + extraRead} > 420)`,
        );
      }
    }
  }
}

// --- M4 Content Checks: CAREER_PREP.json & PROJECTS_STUDIO.json ---
const careerPrepPath = 'content/career/CAREER_PREP.json';
if (!fs.existsSync(path.join(ROOT, careerPrepPath))) {
  if (!PHASE02_ONLY) err(`Missing required M4 career preparation bank: ${careerPrepPath}`);
} else {
  const cp = readJson(careerPrepPath);
  if (cp) {
    if (!cp.cvBlueprint?.templateMd || !cp.githubAndDefense?.githubProfileReadmeMd || !Array.isArray(cp.interviewBanks) || cp.interviewBanks.length < 6) {
      err(`${careerPrepPath} missing cvBlueprint, githubAndDefense, or >= 6 interviewBanks`);
    }
    scanPlaceholders(cp, careerPrepPath);
  }
}

const projectsStudioPath = 'content/projects/PROJECTS_STUDIO.json';
let projectStudioCount = 0;
if (!fs.existsSync(path.join(ROOT, projectsStudioPath))) {
  if (!PHASE02_ONLY) err(`Missing required M4 project studio bank: ${projectsStudioPath}`);
} else {
  const ps = readJson(projectsStudioPath);
  const psProjects = ps?.projects ?? [];
  projectStudioCount = psProjects.length;
  const psIds = new Set();
  for (const p of psProjects) {
    if (!p?.id || !p.titleVi || !p.problemStatementVi || !Array.isArray(p.milestones) || p.milestones.length === 0) {
      err(`${projectsStudioPath} project incomplete: ${p?.id ?? 'unknown'}`);
      continue;
    }
    if (psIds.has(p.id)) err(`${projectsStudioPath} duplicate project id ${p.id}`);
    psIds.add(p.id);
    const graphProject = graphProjectsMap.get(p.id);
    if (!graphProject) {
      err(`${projectsStudioPath} unknown project id ${p.id} not in CURRICULUM_GRAPH.json`);
    }
    if (graphProject && p.estMinutes !== graphProject.estMinutes) {
      err(`${projectsStudioPath} project ${p.id} estimated minutes differ from the curriculum graph`);
    }
    if (!Array.isArray(p.starterFilesPreview) || p.starterFilesPreview.length === 0 || !Array.isArray(p.referenceFilesPreview) || p.referenceFilesPreview.length === 0) {
      err(`${projectsStudioPath} project ${p.id} missing starterFilesPreview or referenceFilesPreview`);
    } else {
      for (const preview of [...p.starterFilesPreview, ...p.referenceFilesPreview]) {
        const source = typeof preview?.path === 'string' ? path.resolve(ROOT, preview.path) : '';
        const insideProjects = source.startsWith(`${path.join(ROOT, 'projects')}${path.sep}`);
        if (!insideProjects || !fs.existsSync(source) || !fs.statSync(source).isFile()) {
          err(`${projectsStudioPath} project ${p.id} missing preview source ${preview?.path}`);
          continue;
        }
        const normalize = (value) => value.replace(/\r\n/g, '\n').trimEnd();
        if (typeof preview.code !== 'string' || normalize(preview.code) !== normalize(fs.readFileSync(source, 'utf8'))) {
          err(`${projectsStudioPath} project ${p.id} preview differs from ${preview.path}`);
        }
      }
    }
    const { starterFilesPreview: _starterFiles, ...nonStarterFields } = p;
    void _starterFiles;
    scanPlaceholders(nonStarterFields, `${projectsStudioPath}#${p.id}`);
  }
  for (const gid of graphProjectsMap.keys()) {
    if (!psIds.has(gid)) {
      err(`${projectsStudioPath} missing project ${gid} from CURRICULUM_GRAPH.json`);
    }
  }
}

// --- Rule 18 (M3-VETO-01): Option-index distribution bias guard (> 45% per bank >= 10 items) ---
for (const [fileName, indices] of singleChoiceBanks.exercisesByFile.entries()) {
  if (PHASE02_ONLY && !['phase-00-02.json', 'phase-01-vertical.json'].includes(fileName)) continue;
  checkIndexBias(indices, `content/exercises/${fileName}`);
}
for (const [fileName, indices] of singleChoiceBanks.assessmentsByFile.entries()) {
  if (PHASE02_ONLY && fileName !== 'ASSESSMENTS.json') continue;
  checkIndexBias(indices, `content/assessments/${fileName}`);
}
if (PHASE02_ONLY) {
  checkIndexBias(singleChoiceBanks.quizChecksPhase02, 'Phase 0-2 lesson quizChecks');
} else {
  checkIndexBias(singleChoiceBanks.exercisesAll, 'All exercises MCQ/PREDICT_OUTPUT');
  checkIndexBias(singleChoiceBanks.quizChecksAll, 'All lesson quizChecks');
  checkIndexBias(singleChoiceBanks.assessmentsAll, 'All assessments SINGLE_CHOICE');
  checkIndexBias(singleChoiceBanks.readingsAll, 'All English reading comprehension questions');
}

if (warnings.length > 0) {
  console.log('Content validation warnings:');
  for (const w of warnings) console.log(' - [warn]', w);
}

if (errors.length > 0) {
  console.error(`Content validation FAILED (${errors.length} errors):`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(
  `Content validation PASSED (${PHASE02_ONLY ? 'phase02-only' : 'full-M3'}): ${authoredLessons.size}/${graphLessonsMap.size} lessons, ${exercisesMap.size} exercises, ${assessmentsMap.size}/${graphAssessmentsMap.size} assessments, ${glossaryTermsMap.size} glossary terms, ${readingCount} English readings, ${projectStudioCount}/${graphProjectsMap.size} studio projects, ${sourcesJson?.sources?.length ?? 0} verified sources, ${weekly?.weeks?.length ?? 0} weeks.`,
);
