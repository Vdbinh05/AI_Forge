import curriculumGraphJson from '../../../content/curriculum/CURRICULUM_GRAPH.json';
import evidenceIndexJson from '../../../content/curriculum/EVIDENCE_INDEX.json';
import weeklyPlanJson from '../../../content/curriculum/WEEKLY_PLAN.json';
import careerMatrixJson from '../../../content/career/CAREER_SKILL_MATRIX.json';
import sourceCatalogJson from '../../../content/resources/SOURCE_CATALOG.json';
import glossaryJson from '../../../content/glossary/GLOSSARY.json';
import glossaryP03_06Json from '../../../content/glossary/glossary-p03-06.json';
import glossaryP07_11Json from '../../../content/glossary/glossary-p07-11.json';
import glossaryDaAgentsJson from '../../../content/glossary/glossary-da-agents.json';
import assessmentsJson from '../../../content/assessments/ASSESSMENTS.json';
import assessmentsP03_06Json from '../../../content/assessments/phase-03-06.json';
import assessmentsP07_11Json from '../../../content/assessments/phase-07-11-tracks.json';
import assessmentsTrackDaJson from '../../../content/assessments/track-da.json';
import lessonP00_01Json from '../../../content/lessons/phase-00/lesson-p00-01.json';
import lessonP01_01Json from '../../../content/lessons/phase-01/lesson-p01-01.json';
import lessonP01_02Json from '../../../content/lessons/phase-01/lesson-p01-02.json';
import lessonP01_03Json from '../../../content/lessons/phase-01/lesson-p01-03.json';
import verticalExercisesJson from '../../../content/exercises/phase-01-vertical.json';
import { CAREER_TARGET_VI } from '@/lib/content/careerTranslations';
import type {
  CareerRequirement,
  Course,
  ExecutionRuntime,
  Exercise,
  GlossaryEntry,
  Lesson,
  Module,
  Phase,
  Project,
  ProjectMilestone,
  Resource,
  Skill,
  Track,
  VocabularyEntry,
} from '@/types/domain';

export interface GraphLessonNode {
  id: string;
  nodeType: string;
  phaseId: string;
  moduleId: string;
  phase: number | null;
  title: string;
  titleVi: string;
  titleEn: string;
  estMinutes: number;
  prerequisites: string[];
  skillIds: string[];
  executionRuntime: ExecutionRuntime;
}

export interface GraphAssessmentNode {
  id: string;
  phaseId: string;
  moduleId: string;
  titleVi: string;
  titleEn: string;
  estMinutes: number;
  prerequisites: string[];
  skillIds: string[];
  examMode: boolean;
}

export interface GraphProjectNode {
  id: string;
  kind: 'mini-project' | 'portfolio-project' | 'research-extension';
  phaseId: string;
  moduleId: string;
  titleVi: string;
  titleEn: string;
  estMinutes: number;
  prerequisites: string[];
  skillIds: string[];
  executionRuntime: ExecutionRuntime;
}

export interface WeeklyActivity {
  refId: string;
  kind: string;
  titleVi: string;
  minutes: number;
}

export interface WeekPlanEntry {
  week: number;
  segment: string;
  focusPhase: string;
  titleVi: string;
  activities: WeeklyActivity[];
  maxAllowedMinutes: number;
  totalMinutes: number;
  reviewMinutes: number;
  lessonCount: number;
}

export interface AssessmentQuestionSpec {
  id: string;
  domain: string;
  type: 'SINGLE_CHOICE' | 'MULTI_SELECT' | 'NUMERIC' | 'RUBRIC_SELF_REVIEW' | 'CODE_DEBUG';
  promptMarkdownVi: string;
  codeSnippet?: string;
  optionsVi?: string[];
  correctIndex?: number;
  correctIndices?: number[];
  numericAnswer?: number;
  numericTolerance?: number;
  rubricChecklistVi?: string[];
  requiredPackages?: string[];
  starterCode?: string;
  referenceSolution?: string;
  testCases?: Array<{
    id: string;
    nameVi: string;
    visibility: 'VISIBLE' | 'HIDDEN';
    testCode: string;
  }>;
  explanationVi: string;
  points: number;
}

export interface AssessmentSpec {
  id: string;
  phaseId: string;
  kind: 'DIAGNOSTIC' | 'MASTERY_GATE';
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  estMinutes: number;
  passThreshold: number;
  examModeDefault: boolean;
  skillIds: string[];
  questions: AssessmentQuestionSpec[];
}

export interface CareerTargetSpec {
  id: string;
  target_code: string;
  company: string;
  role_title: string;
  horizon: string;
  readiness_disclaimer: string;
  requirements: CareerRequirement[];
}

export interface ReferenceLessonPreview {
  id: string;
  phaseId?: string;
  phaseNumber?: number;
  phaseSlug?: string;
  lessonSlug?: string;
  chunkFile?: string;
  title: string;
  tagline?: string;
  description?: string;
  originalPath?: string;
  lessonType?: string;
  languages?: string[];
  estMinutes?: number;
  learningObjectives?: string[];
  sections?: Array<{ heading: string; level: number; body: string }>;
  translationStatus: string;
  reviewStatus: string;
  sourceRepo?: string;
  sourceCommit?: string;
  license?: string;
}

export interface ReferenceIndexLessonEntry {
  id: string;
  phaseId: string;
  phaseNumber: number;
  chunkFile: string;
  sourceRepo: string;
  sourceCommit: string;
  originalPath: string;
  license: string;
  importDate: string;
  translationStatus: string;
  reviewStatus: string;
  title: string;
  description: string;
  estMinutes?: number;
  keywords?: string[];
}

export interface ReferenceIndexData {
  schemaVersion?: number;
  sourceRepo?: string;
  sourceCommit?: string;
  license?: string;
  importDate?: string;
  totalLessons?: number;
  lessons?: ReferenceIndexLessonEntry[];
}

export const COURSE_SPEC: Course = {
  id: 'course-ai-forge-v2',
  titleVi: 'AI Forge V3 — Lộ trình Kỹ sư AI / Thị giác máy tính & Phân tích Dữ liệu cá nhân hóa',
  titleEn: 'AI Forge V3 — Personalized AI / Computer Vision & Data Analytics IDE',
  descriptionVi:
    'Hệ thống học tập local-first cho sinh viên CNTT năm 3 nền C++ quay lại Python và hướng tới AI/CV Engineering hoặc Data Analyst trong 420 phút/tuần.',
  version: curriculumGraphJson.version,
  weeklyBudgetMinutes: 420,
  coreWeeks: 12,
};

export const PHASES: Phase[] = curriculumGraphJson.phases as Phase[];
export const MODULES: Module[] = curriculumGraphJson.modules as Module[];
export const SKILLS: Skill[] = curriculumGraphJson.skills as Skill[];
export const GRAPH_LESSONS: GraphLessonNode[] = curriculumGraphJson.nodes as GraphLessonNode[];
export const GRAPH_ASSESSMENTS: GraphAssessmentNode[] = curriculumGraphJson.assessments as GraphAssessmentNode[];
export const GRAPH_PROJECTS: GraphProjectNode[] = curriculumGraphJson.projects as GraphProjectNode[];

const hasTrackDaPhase = PHASES.some((p) => p.id === 'track-da');

export const TRACKS: Array<Track & { phaseIds: string[] }> = [
  {
    id: 'track-core',
    code: 'CORE',
    titleVi: 'Core Path (12 tuần đầu <= 420p/tuần)',
    titleEn: 'Core Path (Phases 0-6)',
    descriptionVi:
      'Chẩn đoán đầu vào, Phục hồi Python từ nền C++, Git/NumPy/Pandas/SQL, Toán AI, ML cổ điển, PyTorch 8GB VRAM và Portfolio Project 1.',
    phaseIds: ['phase-00', 'phase-01', 'phase-02', 'phase-03', 'phase-04', 'phase-05', 'phase-06'],
  },
  {
    id: 'track-extension',
    code: 'CORE',
    titleVi: 'Career & Research Extension (Tuần 13-22)',
    titleEn: 'Extension Path (Phases 7-11)',
    descriptionVi:
      'Vector Search (FAISS/Milvus/CLIP), Grounded RAG, Bounded Agents & LLMOps, Transformers/VLMs/LoRA 8GB, Object Detection & NVIDIA TAO, Nghiên cứu AI.',
    phaseIds: ['phase-07', 'phase-08', 'phase-09', 'phase-10', 'phase-11'],
  },
  {
    id: 'track-a',
    code: 'TRACK_A_DSA',
    titleVi: 'Track A: DSA Python song song',
    titleEn: 'Track A: Data Structures & Algorithms',
    descriptionVi: '10 bài rèn cấu trúc dữ liệu & giải thuật Python để phỏng vấn thực tập AI.',
    phaseIds: ['track-a'],
  },
  {
    id: 'track-b',
    code: 'TRACK_B_ENGLISH',
    titleVi: 'Track B: Tiếng Anh kỹ thuật cho AI',
    titleEn: 'Track B: Technical English for AI',
    descriptionVi: '12 bài đọc traceback, tài liệu chính thức, paper CV và trả lời phỏng vấn.',
    phaseIds: ['track-b'],
  },
  ...(hasTrackDaPhase
    ? [
        {
          id: 'track-da',
          code: 'TRACK_DA' as const,
          titleVi: 'Track DA: Phân tích dữ liệu thực chiến (Data Analyst)',
          titleEn: 'Track DA: Practical Data Analyst Path',
          descriptionVi:
            'Rẽ nhánh từ nền tảng Python/Pandas/SQL sang Grain & Chất lượng dữ liệu, SQL JOIN/CTE/Window, KPI & Star Schema, Funnel/Cohort, A/B Testing, Power BI/DAX và Bản ghi nhớ quyết định.',
          phaseIds: ['track-da'],
        },
      ]
    : []),
];

const scheduledWeeks: WeekPlanEntry[] = weeklyPlanJson.weeks.map((week) => ({
  ...week,
  totalMinutes: week.activities.reduce((total, activity) => total + activity.minutes, 0),
  reviewMinutes: week.activities
    .filter((activity) => activity.kind === 'review')
    .reduce((total, activity) => total + activity.minutes, 0),
  lessonCount: week.activities.filter((activity) => activity.kind === 'lesson').length,
}));

export const WEEKLY_PLAN = {
  schemaVersion: weeklyPlanJson.schemaVersion,
  version: weeklyPlanJson.version,
  weeklyCeilingMinutes: weeklyPlanJson.weeklyCeilingMinutes,
  coreWeeksCount: weeklyPlanJson.coreWeeksCount,
  core12WeekPlannedMinutes: scheduledWeeks
    .slice(0, 12)
    .reduce((sum, week) => sum + week.totalMinutes, 0),
  totalPlannedMinutes: scheduledWeeks.reduce((sum, week) => sum + week.totalMinutes, 0),
  totalWeeks: scheduledWeeks.length,
  weeks: scheduledWeeks,
};

export const SOURCES: Resource[] = sourceCatalogJson.sources as Resource[];
export const SOURCE_CATALOG_META = {
  verifiedAt: sourceCatalogJson.verifiedAt,
  verificationNote: sourceCatalogJson.verificationNote,
};

function deduplicateGlossary(entries: GlossaryEntry[]): GlossaryEntry[] {
  const seen = new Set<string>();
  const unique: GlossaryEntry[] = [];
  for (const entry of entries) {
    if (entry?.id && !seen.has(entry.id)) {
      seen.add(entry.id);
      unique.push(entry);
    }
  }
  return unique;
}

export const GLOSSARY: GlossaryEntry[] = deduplicateGlossary([
  ...(glossaryJson.entries as GlossaryEntry[]),
  ...(glossaryP03_06Json.entries as GlossaryEntry[]),
  ...(glossaryP07_11Json.entries as GlossaryEntry[]),
  ...(glossaryDaAgentsJson.entries as GlossaryEntry[]),
]);

export const VOCABULARY_DECK: VocabularyEntry[] = GLOSSARY.map((entry, idx) => ({
  id: `vocab-${entry.id}`,
  lessonId: `lesson-eng-${String((idx % 12) + 1).padStart(2, '0')}`,
  wordEn: entry.termEn,
  pos: entry.category,
  meaningVi: `${entry.termVi}: ${entry.definitionVi}`,
  contextSentenceEn: entry.exampleCode ?? entry.termEn,
  explanationVi: entry.cppAnalogyVi ?? entry.definitionVi,
}));

const baseAssessmentsById = new Map<string, AssessmentSpec>();
for (const pack of [
  assessmentsJson.assessments as AssessmentSpec[],
  assessmentsP03_06Json.assessments as AssessmentSpec[],
  assessmentsP07_11Json.assessments as AssessmentSpec[],
  assessmentsTrackDaJson.assessments as AssessmentSpec[],
]) {
  for (const item of pack ?? []) {
    if (item?.id && !baseAssessmentsById.has(item.id)) {
      baseAssessmentsById.set(item.id, item);
    }
  }
}
const indexedGateAssessments = (
  evidenceIndexJson as {
    assessments?: Record<
      string,
      {
        phaseId: string;
        passThreshold: number;
        questions: AssessmentQuestionSpec[];
      }
    >;
  }
).assessments ?? {};

export const ASSESSMENTS: AssessmentSpec[] = GRAPH_ASSESSMENTS.map((graphNode) => {
  const full = baseAssessmentsById.get(graphNode.id);
  if (full) return full;
  const indexed = indexedGateAssessments[graphNode.id];
  return {
    id: graphNode.id,
    phaseId: graphNode.phaseId,
    kind: graphNode.id === 'assess-diag-00' ? 'DIAGNOSTIC' : 'MASTERY_GATE',
    titleVi: graphNode.titleVi,
    titleEn: graphNode.titleEn,
    descriptionVi: `Cổng đánh giá năng lực ${graphNode.titleVi} (yêu cầu đạt ngưỡng điểm và vượt qua toàn bộ câu hỏi CODE_DEBUG).`,
    estMinutes: graphNode.estMinutes,
    passThreshold: indexed?.passThreshold ?? 0.8,
    examModeDefault: graphNode.examMode,
    skillIds: graphNode.skillIds,
    questions: (indexed?.questions ?? []).map((q) => ({
      ...q,
      promptMarkdownVi: q.promptMarkdownVi || q.id,
      explanationVi: q.explanationVi || q.id,
    })),
  };
});

export const DETAILED_LESSONS: Record<string, Lesson> = {
  'lesson-p00-01': lessonP00_01Json as Lesson,
  'lesson-p01-01': lessonP01_01Json as Lesson,
  'lesson-p01-02': lessonP01_02Json as Lesson,
  'lesson-p01-03': lessonP01_03Json as Lesson,
};

export const VERTICAL_EXERCISES: Exercise[] = verticalExercisesJson.exercises as Exercise[];
const verticalExerciseById = new Map(VERTICAL_EXERCISES.map((ex) => [ex.id, ex]));

function runtimeHardwareNote(runtime: ExecutionRuntime): string {
  switch (runtime) {
    case 'PYODIDE_BROWSER':
      return 'Chạy thử thuật toán trực tiếp trong Pyodide trình duyệt; khi hoàn thiện repo, chạy bằng `.venv` cục bộ.';
    case 'LOCAL_PYTHON_CPU':
      return 'Chạy cục bộ trên Windows 11 PowerShell + `.venv` Python 3.11–3.13 CPU (16GB RAM).';
    case 'LOCAL_RTX4060_GPU':
      return 'Chạy cục bộ trên Windows 11 + NVIDIA RTX 4060 8GB VRAM (khuyến nghị `torch.cuda.amp.autocast`, batch size hợp lý).';
    case 'LOCAL_WSL2_DOCKER':
      return 'Chạy trong Windows 11 WSL2 Ubuntu + Docker + NVIDIA Container Toolkit (RTX 4060 8GB).';
  }
}

type CompactMilestoneTuple = [string, string, string, string];

const indexedProjectMilestoneSpecs =
  (
    evidenceIndexJson as unknown as {
      projectMilestoneSpecs?: Record<string, Array<ProjectMilestone | CompactMilestoneTuple>>;
    }
  ).projectMilestoneSpecs ?? {};

const indexedProjectMilestoneIds =
  (
    evidenceIndexJson as unknown as {
      projectMilestones?: Record<string, string[]>;
    }
  ).projectMilestones ?? {};

export const DETAILED_PROJECTS: Project[] = GRAPH_PROJECTS.map((proj) => {
  const syncedSpecs = indexedProjectMilestoneSpecs[proj.id];
  const syncedIds = indexedProjectMilestoneIds[proj.id];
  const fallbackMilestones: ProjectMilestone[] =
    syncedSpecs && syncedSpecs.length > 0
      ? syncedSpecs.map((item) =>
          Array.isArray(item)
            ? {
                id: item[0],
                titleVi: item[1],
                deliverableVi: item[2],
                verificationCommand: item[3],
              }
            : item,
        )
      : syncedIds && syncedIds.length > 0
        ? syncedIds.map((mId, idx) => ({
            id: mId,
            titleVi: `Cột mốc ${idx + 1}: ${mId}`,
            deliverableVi: `Hoàn thiện mã nguồn trong starter/ và vượt qua bộ kiểm thử tự động.`,
            verificationCommand: `npm.cmd run verify:project -- ${proj.id}`,
          }))
        : [
            {
              id: `${proj.id}-m1`,
              titleVi: 'Bước 1: Thiết kế cấu trúc module & dữ liệu đầu vào',
              deliverableVi: 'Khởi tạo `.venv` sạch, seed cố định và kiểm tra dữ liệu đầu vào.',
              verificationCommand: `npm.cmd run verify:project -- ${proj.id}`,
            },
          ];

  return {
    id: proj.id,
    kind: proj.kind,
    phaseId: proj.phaseId,
    titleVi: proj.titleVi,
    titleEn: proj.titleEn,
    summaryVi:
      proj.kind === 'mini-project'
        ? `Mini-project thực hành tổng hợp cuối phase (${proj.estMinutes} phút), rèn tự viết code và kiểm tra edge case.`
        : proj.kind === 'portfolio-project'
          ? `Dự án Portfolio trọng tâm cho CV thực tập kỹ sư AI / Thị giác máy tính / Phân tích dữ liệu (${proj.estMinutes} phút).`
          : `Dự án mở rộng nghiên cứu đại học: đọc paper gốc, chạy ablation study và viết báo cáo thực nghiệm.`,
    estMinutes: proj.estMinutes,
    executionRuntime: proj.executionRuntime,
    hardwareNotesVi: runtimeHardwareNote(proj.executionRuntime),
    prerequisites: proj.prerequisites,
    skillIds: proj.skillIds,
    milestones: fallbackMilestones,
    rubricVi: [
      'Code tự viết có giải thích thiết kế rõ ràng, kiểm soát grain dữ liệu và không rò rỉ train/val/test.',
      'Đo và ghi nhận trung thực metric, giới hạn phần cứng RTX 4060 8GB / 16GB RAM và phân tích các ca lỗi.',
      'Vượt qua bộ kiểm thử `unittest` qua `npm.cmd run verify:project` và có README hướng dẫn tái lập.',
    ],
  };
});

export const CAREER_MATRIX_META = {
  version: careerMatrixJson.version,
  verified_at: careerMatrixJson.verified_at,
  epistemic_note: careerMatrixJson.epistemic_note,
};

export const CAREER_TARGETS: CareerTargetSpec[] = (
  careerMatrixJson as { tracks: CareerTargetSpec[] }
).tracks;

export function getLessonNode(lessonId: string): GraphLessonNode | undefined {
  return GRAPH_LESSONS.find((item) => item.id === lessonId);
}

export function getDetailedLesson(lessonId: string): Lesson | undefined {
  return DETAILED_LESSONS[lessonId];
}

export function getExercisesForLesson(lessonId: string): Exercise[] {
  const indexedExercises = evidenceIndexJson.exercises as unknown as Record<
    string,
    [string, string[], string, Exercise['level'], Exercise['modality'], (string | null)?]
  >;
  const matches: Exercise[] = [];
  const lessonRuntime = getLessonNode(lessonId)?.executionRuntime ?? 'PYODIDE_BROWSER';

  for (const [exId, meta] of Object.entries(indexedExercises)) {
    if (meta[0] !== lessonId) continue;
    const full = verticalExerciseById.get(exId);
    if (full) {
      matches.push(full);
      continue;
    }
    const [, skillIds, titleVi, level, modality, variantOf] = meta;
    matches.push({
      id: exId,
      lessonId,
      skillIds,
      level,
      modality,
      titleVi,
      promptMarkdownVi: titleVi,
      estMinutes: 10,
      executionRuntime: lessonRuntime,
      requiredPackages: [],
      testCases: [],
      hints: [
        { level: 1, labelVi: 'Gợi ý 1', contentVi: titleVi },
        { level: 2, labelVi: 'Gợi ý 2', contentVi: titleVi },
        { level: 3, labelVi: 'Gợi ý 3', contentVi: titleVi },
        { level: 4, labelVi: 'Gợi ý 4', contentVi: titleVi },
        { level: 5, labelVi: 'Gợi ý 5', contentVi: titleVi },
        { level: 6, labelVi: 'Gợi ý 6', contentVi: titleVi },
      ],
      referenceSolution: titleVi,
      ...(variantOf ? { variantOfExerciseId: variantOf } : {}),
      explanationVi: titleVi,
    });
  }
  return matches;
}

export function getAssessmentSpec(assessmentId: string): AssessmentSpec | undefined {
  return ASSESSMENTS.find((a) => a.id === assessmentId);
}

export function getProjectSpec(projectId: string): Project | undefined {
  return DETAILED_PROJECTS.find((p) => p.id === projectId);
}

export function getSourcesForLesson(
  lessonId: string,
  explicitSourceIds?: readonly string[],
): Resource[] {
  if (explicitSourceIds && explicitSourceIds.length > 0) {
    const byId = new Map(SOURCES.map((s) => [s.id, s]));
    const ordered = explicitSourceIds
      .map((id) => byId.get(id))
      .filter((s): s is Resource => Boolean(s));
    for (const src of SOURCES) {
      if (src.linkedLessonIds.includes(lessonId) && !explicitSourceIds.includes(src.id)) {
        ordered.push(src);
      }
    }
    return ordered;
  }
  return SOURCES.filter((src) => src.linkedLessonIds.includes(lessonId));
}

export function getPhaseById(phaseId: string): Phase | undefined {
  return PHASES.find((p) => p.id === phaseId);
}

export function getModuleById(moduleId: string): Module | undefined {
  return MODULES.find((m) => m.id === moduleId);
}

export function getSkillById(skillId: string): Skill | undefined {
  return SKILLS.find((s) => s.id === skillId);
}

export async function fetchReferenceIndex(): Promise<ReferenceIndexData> {
  const res = await fetch('/data/reference/index.json');
  if (!res.ok) {
    throw new Error(`Không thể tải chỉ mục thư viện tham khảo (HTTP ${res.status}).`);
  }
  return (await res.json()) as ReferenceIndexData;
}

export async function fetchReferencePhaseChunk(
  phaseFileOrChunkPath: string,
): Promise<{
  phaseTitle?: string;
  phaseSlug?: string;
  lessons: ReferenceLessonPreview[];
}> {
  const baseName = phaseFileOrChunkPath.split('/').pop() ?? phaseFileOrChunkPath;
  const safeName = baseName.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeName.endsWith('.json')) {
    throw new Error('Tên tệp phân mảnh tài liệu không hợp lệ.');
  }
  const res = await fetch(`/data/reference/phases/${safeName}`);
  if (!res.ok) {
    throw new Error(`Không thể tải phân mảnh tài liệu ${safeName} (HTTP ${res.status}).`);
  }
  return (await res.json()) as {
    phaseTitle?: string;
    phaseSlug?: string;
    lessons: ReferenceLessonPreview[];
  };
}

export interface CurriculumSearchResult {
  id: string;
  kind:
    | 'lesson'
    | 'exercise'
    | 'assessment'
    | 'project'
    | 'glossary'
    | 'source'
    | 'reference'
    | 'career';
  titleVi: string;
  subtitleEn?: string;
  href: string;
}

export function searchCurriculum(
  rawQuery: string,
  extraReferenceLessons: ReferenceLessonPreview[] = [],
): CurriculumSearchResult[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const results: CurriculumSearchResult[] = [];
  const trackByPhaseId = new Map<string, (typeof TRACKS)[number]>();
  for (const track of TRACKS) {
    for (const phaseId of track.phaseIds) {
      trackByPhaseId.set(phaseId, track);
    }
  }

  for (const lesson of GRAPH_LESSONS) {
    const track = trackByPhaseId.get(lesson.phaseId);
    if (
      lesson.id.toLowerCase().includes(q) ||
      lesson.phaseId.toLowerCase().includes(q) ||
      (track?.code.toLowerCase().includes(q) ?? false) ||
      (track?.titleVi.toLowerCase().includes(q) ?? false) ||
      lesson.titleVi.toLowerCase().includes(q) ||
      lesson.titleEn.toLowerCase().includes(q)
    ) {
      results.push({
        id: lesson.id,
        kind: 'lesson',
        titleVi: lesson.titleVi,
        subtitleEn: lesson.titleEn,
        href: `/learn/${lesson.id}`,
      });
    }
  }

  const indexedExercises = evidenceIndexJson.exercises as unknown as Record<
    string,
    [string, string[], string, string, string, (string | null)?]
  >;
  for (const [exId, meta] of Object.entries(indexedExercises)) {
    const [lessonId, , titleVi, level, modality, variantOf] = meta;
    if (
      exId.toLowerCase().includes(q) ||
      titleVi.toLowerCase().includes(q) ||
      lessonId.toLowerCase().includes(q)
    ) {
      results.push({
        id: exId,
        kind: 'exercise',
        titleVi,
        subtitleEn: `${level} · ${modality}${variantOf ? ' · Biến thể' : ''}`,
        href: `/practice/${exId}`,
      });
    }
  }

  for (const assess of GRAPH_ASSESSMENTS) {
    const track = trackByPhaseId.get(assess.phaseId);
    if (
      assess.id.toLowerCase().includes(q) ||
      assess.phaseId.toLowerCase().includes(q) ||
      (track?.code.toLowerCase().includes(q) ?? false) ||
      assess.titleVi.toLowerCase().includes(q) ||
      assess.titleEn.toLowerCase().includes(q)
    ) {
      results.push({
        id: assess.id,
        kind: 'assessment',
        titleVi: assess.titleVi,
        subtitleEn: assess.titleEn,
        href: assess.id === 'assess-diag-00' ? '/onboarding' : `/assessments/${assess.id}`,
      });
    }
  }

  for (const proj of GRAPH_PROJECTS) {
    const track = trackByPhaseId.get(proj.phaseId);
    if (
      proj.id.toLowerCase().includes(q) ||
      proj.phaseId.toLowerCase().includes(q) ||
      (track?.code.toLowerCase().includes(q) ?? false) ||
      proj.titleVi.toLowerCase().includes(q) ||
      proj.titleEn.toLowerCase().includes(q)
    ) {
      results.push({
        id: proj.id,
        kind: 'project',
        titleVi: proj.titleVi,
        subtitleEn: proj.titleEn,
        href: `/projects/${proj.id}`,
      });
    }
  }

  for (const target of CAREER_TARGETS) {
    const targetVi = CAREER_TARGET_VI[target.id];
    if (
      target.id.toLowerCase().includes(q) ||
      target.target_code.toLowerCase().includes(q) ||
      target.company.toLowerCase().includes(q) ||
      target.role_title.toLowerCase().includes(q) ||
      (targetVi?.roleTitleVi.toLowerCase().includes(q) ?? false) ||
      (targetVi?.targetLabelVi.toLowerCase().includes(q) ?? false)
    ) {
      results.push({
        id: target.id,
        kind: 'career',
        titleVi: targetVi?.roleTitleVi ?? target.role_title,
        subtitleEn: `${target.id} · ${target.company}`,
        href: '/career',
      });
    }
  }

  for (const term of GLOSSARY) {
    if (
      term.termEn.toLowerCase().includes(q) ||
      term.termVi.toLowerCase().includes(q) ||
      term.definitionVi.toLowerCase().includes(q)
    ) {
      results.push({
        id: term.id,
        kind: 'glossary',
        titleVi: `${term.termEn} — ${term.termVi}`,
        subtitleEn: term.category,
        href: `/english?q=${encodeURIComponent(term.termEn)}`,
      });
    }
  }

  for (const src of SOURCES) {
    if (src.title.toLowerCase().includes(q) || src.org.toLowerCase().includes(q)) {
      results.push({
        id: src.id,
        kind: 'source',
        titleVi: src.title,
        subtitleEn: `${src.org} · ${src.credibility}`,
        href: `/resources?q=${encodeURIComponent(src.title)}`,
      });
    }
  }

  for (const ref of extraReferenceLessons) {
    if (ref.title.toLowerCase().includes(q) || ref.id.toLowerCase().includes(q)) {
      results.push({
        id: ref.id,
        kind: 'reference',
        titleVi: `${ref.title} (ORIGINAL_ENGLISH)`,
        subtitleEn: ref.originalPath,
        href: `/resources?tab=reference&q=${encodeURIComponent(ref.title)}`,
      });
    }
  }

  return results.slice(0, 40);
}
