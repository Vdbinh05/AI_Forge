import fs from 'node:fs';
import path from 'node:path';
import type {
  Exercise,
  GlossaryEntry,
  Lesson,
} from '@/types/domain';
import type { AssessmentSpec } from '@/lib/content/curriculum';

export interface EnglishReadingSpec {
  id: string;
  week: number;
  lessonId: string;
  topicVi: string;
  passageEn: string;
  vocabulary: Array<{
    wordEn: string;
    pos: string;
    meaningVi: string;
    exampleEn: string;
  }>;
  comprehensionQuestions: Array<{
    id: string;
    questionVi: string;
    optionsVi: string[];
    correctIndex: number;
    explanationVi: string;
  }>;
  summaryPromptVi: string;
  summaryRubricVi: string[] | string;
}

const ROOT = process.cwd();

function readJsonSafe<T>(fullPath: string): T | null {
  try {
    if (!fs.existsSync(fullPath)) return null;
    return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
  } catch {
    return null;
  }
}

export function loadAllAuthoredLessons(): Record<string, Lesson> {
  const lessonsDir = path.join(ROOT, 'content', 'lessons');
  const map: Record<string, Lesson> = {};
  if (!fs.existsSync(lessonsDir)) return map;

  for (const sub of fs.readdirSync(lessonsDir, { withFileTypes: true })) {
    if (!sub.isDirectory()) continue;
    const subDir = path.join(lessonsDir, sub.name);
    for (const file of fs.readdirSync(subDir)) {
      if (!file.endsWith('.json')) continue;
      const parsed = readJsonSafe<Lesson>(path.join(subDir, file));
      if (parsed && parsed.id) {
        map[parsed.id] = parsed;
      }
    }
  }
  return map;
}

export function loadAuthoredLessonById(lessonId: string): Lesson | null {
  const lessonsDir = path.join(ROOT, 'content', 'lessons');
  if (!fs.existsSync(lessonsDir)) return null;
  const safeId = lessonId.replace(/[^a-zA-Z0-9_-]/g, '');
  for (const sub of fs.readdirSync(lessonsDir, { withFileTypes: true })) {
    if (!sub.isDirectory()) continue;
    const candidate = path.join(lessonsDir, sub.name, `${safeId}.json`);
    if (fs.existsSync(candidate)) {
      return readJsonSafe<Lesson>(candidate);
    }
  }
  return null;
}

export function listAuthoredLessonIds(): string[] {
  return Object.keys(loadAllAuthoredLessons());
}

export function loadAllExercises(): Exercise[] {
  const exDir = path.join(ROOT, 'content', 'exercises');
  if (!fs.existsSync(exDir)) return [];
  const seen = new Set<string>();
  const all: Exercise[] = [];

  for (const file of fs.readdirSync(exDir).sort()) {
    if (!file.endsWith('.json')) continue;
    const parsed = readJsonSafe<{ exercises?: Exercise[] }>(path.join(exDir, file));
    for (const ex of parsed?.exercises ?? []) {
      if (ex?.id && !seen.has(ex.id)) {
        seen.add(ex.id);
        all.push(ex);
      }
    }
  }
  return all;
}

export function loadExercisesForLessonServer(lessonId: string): Exercise[] {
  return loadAllExercises().filter((ex) => ex.lessonId === lessonId);
}

export function loadExerciseByIdServer(exerciseId: string): Exercise | null {
  return loadAllExercises().find((ex) => ex.id === exerciseId) ?? null;
}

export function loadAllAssessmentsServer(): AssessmentSpec[] {
  const dir = path.join(ROOT, 'content', 'assessments');
  if (!fs.existsSync(dir)) return [];
  const seen = new Set<string>();
  const all: AssessmentSpec[] = [];

  // Load ASSESSMENTS.json first so canonical baseline packs lead
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort((a, b) => {
    if (a === 'ASSESSMENTS.json') return -1;
    if (b === 'ASSESSMENTS.json') return 1;
    return a.localeCompare(b);
  });

  for (const file of files) {
    const parsed = readJsonSafe<{ assessments?: AssessmentSpec[] }>(path.join(dir, file));
    for (const a of parsed?.assessments ?? []) {
      if (a?.id && !seen.has(a.id)) {
        seen.add(a.id);
        all.push(a);
      }
    }
  }
  return all;
}

export function loadAssessmentByIdServer(assessmentId: string): AssessmentSpec | null {
  return loadAllAssessmentsServer().find((a) => a.id === assessmentId) ?? null;
}

export function loadAllGlossaryServer(): GlossaryEntry[] {
  const dir = path.join(ROOT, 'content', 'glossary');
  if (!fs.existsSync(dir)) return [];
  const seen = new Set<string>();
  const all: GlossaryEntry[] = [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort((a, b) => {
    if (a === 'GLOSSARY.json') return -1;
    if (b === 'GLOSSARY.json') return 1;
    return a.localeCompare(b);
  });

  for (const file of files) {
    const parsed = readJsonSafe<{ entries?: GlossaryEntry[] }>(path.join(dir, file));
    for (const g of parsed?.entries ?? []) {
      if (g?.id && !seen.has(g.id)) {
        seen.add(g.id);
        all.push(g);
      }
    }
  }
  return all;
}

export function loadEnglishReadingsServer(): EnglishReadingSpec[] {
  const filePath = path.join(ROOT, 'content', 'english', 'readings.json');
  const parsed = readJsonSafe<{ readings?: EnglishReadingSpec[] }>(filePath);
  return parsed?.readings ?? [];
}

export interface CareerPrepSpec {
  schemaVersion: number;
  titleVi: string;
  honestyNoteVi: string;
  cvBlueprint: {
    titleVi: string;
    sectionsVi: Array<{ id: string; headingVi: string; guidanceVi: string }>;
    templateMd: string;
    antiPatternsVi: string[];
  };
  githubAndDefense: {
    githubProfileReadmeMd: string;
    repoHygieneRulesVi: string[];
    antiAiDefenseRulesVi: Array<{ titleVi: string; detailVi: string }>;
    linkedinChecklistVi: string[];
  };
  interviewBanks: Array<{
    id: string;
    category: string;
    difficulty: string;
    questionVi: string;
    promptEn: string;
    rubricChecklistVi: string[];
    commonTrapVi: string;
  }>;
}

export function loadCareerPrepServer(): CareerPrepSpec | null {
  const filePath = path.join(ROOT, 'content', 'career', 'CAREER_PREP.json');
  return readJsonSafe<CareerPrepSpec>(filePath);
}

export interface ProjectStudioFilePreview {
  path: string;
  code: string;
  todosVi?: string[];
}

export interface ProjectStudioMilestone {
  id: string;
  titleVi: string;
  deliverableVi: string;
  verificationCommand: string;
}

export interface ProjectStudioSpec {
  id: string;
  kind: 'mini-project' | 'portfolio-project' | 'research-extension';
  phaseId: string;
  titleVi: string;
  titleEn: string;
  estMinutes: number;
  executionRuntime: 'PYODIDE_BROWSER' | 'LOCAL_PYTHON_CPU' | 'LOCAL_RTX4060_GPU' | 'LOCAL_WSL2_DOCKER';
  skillIds: string[];
  prerequisites: string[];
  problemStatementVi: string;
  motivationVi: string;
  learningObjectivesVi: string[];
  architectureMermaidOrText: string;
  repoStructure: string | string[];
  datasetSourceAndLicense: string | Record<string, unknown>;
  hardwareProfile: string | Record<string, unknown>;
  milestones: ProjectStudioMilestone[];
  starterFilesPreview: ProjectStudioFilePreview[];
  referenceFilesPreview: ProjectStudioFilePreview[];
  debuggingGuideVi: string | string[];
  evaluationMetricsVi: string | string[] | Record<string, unknown>;
  benchmarkTemplateJson: string | Record<string, unknown>;
  readmeTemplateMd: string;
  gitWorkflowVi: string | string[];
  interviewQuestionsVi: Array<string | { questionVi?: string; rubricVi?: string; keyPointsVi?: string[]; promptVi?: string }>;
  extensionChallengesVi: string[];
  rubricVi: string[];
  researchBlueprints?: Array<Record<string, unknown>>;
}

export function loadProjectsStudioServer(): ProjectStudioSpec[] {
  const filePath = path.join(ROOT, 'content', 'projects', 'PROJECTS_STUDIO.json');
  const parsed = readJsonSafe<{ projects?: ProjectStudioSpec[] }>(filePath);
  return parsed?.projects ?? [];
}

export function loadProjectStudioByIdServer(projectId: string): ProjectStudioSpec | null {
  return loadProjectsStudioServer().find((p) => p.id === projectId) ?? null;
}
