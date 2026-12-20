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
const USE_PROD_CACHE = process.env.NODE_ENV === 'production';

let cachedLessonsMap: Record<string, Lesson> | null = null;
let cachedLessonIds: string[] | null = null;
let cachedAllExercises: Exercise[] | null = null;
let cachedExerciseById: Map<string, Exercise> | null = null;
let cachedExercisesByLesson: Map<string, Exercise[]> | null = null;
let cachedAssessments: AssessmentSpec[] | null = null;
let cachedAssessmentById: Map<string, AssessmentSpec> | null = null;
let cachedGlossary: GlossaryEntry[] | null = null;
let cachedEnglishReadings: EnglishReadingSpec[] | null = null;
let cachedCareerPrep: CareerPrepSpec | null | undefined = undefined;
let cachedProjectsStudio: ProjectStudioSpec[] | null = null;
let cachedProjectStudioById: Map<string, ProjectStudioSpec> | null = null;

export function clearServerContentCache(): void {
  cachedLessonsMap = null;
  cachedLessonIds = null;
  cachedAllExercises = null;
  cachedExerciseById = null;
  cachedExercisesByLesson = null;
  cachedAssessments = null;
  cachedAssessmentById = null;
  cachedGlossary = null;
  cachedEnglishReadings = null;
  cachedCareerPrep = undefined;
  cachedProjectsStudio = null;
  cachedProjectStudioById = null;
}

function readJsonSafe<T>(fullPath: string): T | null {
  try {
    if (!fs.existsSync(fullPath)) return null;
    return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
  } catch {
    return null;
  }
}

export function loadAllAuthoredLessons(): Record<string, Lesson> {
  if (USE_PROD_CACHE && cachedLessonsMap) {
    return cachedLessonsMap;
  }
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
  if (USE_PROD_CACHE) {
    cachedLessonsMap = map;
    cachedLessonIds = Object.keys(map);
  }
  return map;
}

export function loadAuthoredLessonById(lessonId: string): Lesson | null {
  if (USE_PROD_CACHE) {
    const map = loadAllAuthoredLessons();
    return map[lessonId] ?? null;
  }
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
  if (USE_PROD_CACHE && cachedLessonIds) {
    return cachedLessonIds;
  }
  return Object.keys(loadAllAuthoredLessons());
}

function ensureExercisesIndex(): {
  all: Exercise[];
  byId: Map<string, Exercise>;
  byLesson: Map<string, Exercise[]>;
} {
  if (USE_PROD_CACHE && cachedAllExercises && cachedExerciseById && cachedExercisesByLesson) {
    return {
      all: cachedAllExercises,
      byId: cachedExerciseById,
      byLesson: cachedExercisesByLesson,
    };
  }
  const exDir = path.join(ROOT, 'content', 'exercises');
  const seen = new Set<string>();
  const all: Exercise[] = [];
  const byId = new Map<string, Exercise>();
  const byLesson = new Map<string, Exercise[]>();

  if (fs.existsSync(exDir)) {
    for (const file of fs.readdirSync(exDir).sort()) {
      if (!file.endsWith('.json')) continue;
      const parsed = readJsonSafe<{ exercises?: Exercise[] }>(path.join(exDir, file));
      for (const ex of parsed?.exercises ?? []) {
        if (ex?.id && !seen.has(ex.id)) {
          seen.add(ex.id);
          all.push(ex);
          byId.set(ex.id, ex);
          const list = byLesson.get(ex.lessonId);
          if (list) {
            list.push(ex);
          } else {
            byLesson.set(ex.lessonId, [ex]);
          }
        }
      }
    }
  }

  if (USE_PROD_CACHE) {
    cachedAllExercises = all;
    cachedExerciseById = byId;
    cachedExercisesByLesson = byLesson;
  }
  return { all, byId, byLesson };
}

export function loadAllExercises(): Exercise[] {
  return ensureExercisesIndex().all;
}

export function loadExercisesForLessonServer(lessonId: string): Exercise[] {
  return ensureExercisesIndex().byLesson.get(lessonId) ?? [];
}

export function loadExerciseByIdServer(exerciseId: string): Exercise | null {
  return ensureExercisesIndex().byId.get(exerciseId) ?? null;
}

export function loadAllAssessmentsServer(): AssessmentSpec[] {
  if (USE_PROD_CACHE && cachedAssessments) {
    return cachedAssessments;
  }
  const dir = path.join(ROOT, 'content', 'assessments');
  if (!fs.existsSync(dir)) return [];
  const seen = new Set<string>();
  const all: AssessmentSpec[] = [];
  const byId = new Map<string, AssessmentSpec>();

  // Load ASSESSMENTS.json first so canonical baseline packs lead
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort((a, b) => {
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
        byId.set(a.id, a);
      }
    }
  }
  if (USE_PROD_CACHE) {
    cachedAssessments = all;
    cachedAssessmentById = byId;
  }
  return all;
}

export function loadAssessmentByIdServer(assessmentId: string): AssessmentSpec | null {
  if (USE_PROD_CACHE) {
    loadAllAssessmentsServer();
    return cachedAssessmentById?.get(assessmentId) ?? null;
  }
  return loadAllAssessmentsServer().find((a) => a.id === assessmentId) ?? null;
}

export function loadAllGlossaryServer(): GlossaryEntry[] {
  if (USE_PROD_CACHE && cachedGlossary) {
    return cachedGlossary;
  }
  const dir = path.join(ROOT, 'content', 'glossary');
  if (!fs.existsSync(dir)) return [];
  const seen = new Set<string>();
  const all: GlossaryEntry[] = [];

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort((a, b) => {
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
  if (USE_PROD_CACHE) {
    cachedGlossary = all;
  }
  return all;
}

export function loadEnglishReadingsServer(): EnglishReadingSpec[] {
  if (USE_PROD_CACHE && cachedEnglishReadings) {
    return cachedEnglishReadings;
  }
  const filePath = path.join(ROOT, 'content', 'english', 'readings.json');
  const parsed = readJsonSafe<{ readings?: EnglishReadingSpec[] }>(filePath);
  const readings = parsed?.readings ?? [];
  if (USE_PROD_CACHE) {
    cachedEnglishReadings = readings;
  }
  return readings;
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
  if (USE_PROD_CACHE && cachedCareerPrep !== undefined) {
    return cachedCareerPrep;
  }
  const filePath = path.join(ROOT, 'content', 'career', 'CAREER_PREP.json');
  const prep = readJsonSafe<CareerPrepSpec>(filePath);
  if (USE_PROD_CACHE) {
    cachedCareerPrep = prep;
  }
  return prep;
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
  projectDir?: string;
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
  interviewQuestionsVi: Array<
    string | { questionVi?: string; rubricVi?: string; keyPointsVi?: string[]; promptVi?: string }
  >;
  extensionChallengesVi: string[];
  rubricVi: string[];
  researchBlueprints?: Array<Record<string, unknown>>;
}

export function loadProjectsStudioServer(): ProjectStudioSpec[] {
  if (USE_PROD_CACHE && cachedProjectsStudio) {
    return cachedProjectsStudio;
  }
  const filePath = path.join(ROOT, 'content', 'projects', 'PROJECTS_STUDIO.json');
  const parsed = readJsonSafe<{ projects?: ProjectStudioSpec[] }>(filePath);
  const projects = parsed?.projects ?? [];
  if (USE_PROD_CACHE) {
    cachedProjectsStudio = projects;
    cachedProjectStudioById = new Map(projects.map((p) => [p.id, p]));
  }
  return projects;
}

export function loadProjectStudioByIdServer(projectId: string): ProjectStudioSpec | null {
  if (USE_PROD_CACHE) {
    loadProjectsStudioServer();
    return cachedProjectStudioById?.get(projectId) ?? null;
  }
  return loadProjectsStudioServer().find((p) => p.id === projectId) ?? null;
}
