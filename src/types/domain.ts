import { z } from 'zod';

export const SCHEMA_VERSION = 1 as const;

export const MAX_SHORT_LABEL_CHARS = 160;
export const MAX_MARKDOWN_OR_CODE_CHARS = 200_000;
export const MAX_READING_SUMMARY_CHARS = 20_000;
export const MAX_ASSESSMENT_CODE_ANSWER_CHARS = 65_536;

export const ExecutionRuntimeEnum = z.enum([
  'PYODIDE_BROWSER',
  'LOCAL_PYTHON_CPU',
  'LOCAL_RTX4060_GPU',
  'LOCAL_WSL2_DOCKER',
]);
export type ExecutionRuntime = z.infer<typeof ExecutionRuntimeEnum>;

export const MasteryStateEnum = z.enum([
  'NOT_STARTED',
  'LEARNING',
  'PRACTICED',
  'ASSESSMENT_PASSED',
  'MASTERED',
  'REVIEW_NEEDED',
]);
export type MasteryState = z.infer<typeof MasteryStateEnum>;

export const PlacementDecisionEnum = z.enum([
  'SKIP',
  'QUICK_REVIEW',
  'FULL_STUDY',
  'EXTRA_PRACTICE',
]);
export type PlacementDecision = z.infer<typeof PlacementDecisionEnum>;

export const AiDependencyRiskEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export type AiDependencyRisk = z.infer<typeof AiDependencyRiskEnum>;

export const LearningPathEnum = z.enum(['AI_ENGINEER', 'DATA_ANALYST']);
export type LearningPath = z.infer<typeof LearningPathEnum>;

export const TranslationStatusEnum = z.enum([
  'ORIGINAL_ENGLISH',
  'MACHINE_TRANSLATED',
  'AI_TECHNICALLY_REVIEWED',
  'HUMAN_REVIEWED',
  'VIETNAMESE_AUTHORED',
]);
export type TranslationStatus = z.infer<typeof TranslationStatusEnum>;

// 1. Course
export const CourseSchema = z.object({
  id: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  descriptionVi: z.string().min(1),
  weeklyBudgetMinutes: z.number().int().positive().max(420),
  coreWeeks: z.number().int().positive(),
  version: z.string().min(1),
});
export type Course = z.infer<typeof CourseSchema>;

// 2. Track
export const TrackSchema = z.object({
  id: z.string().min(1),
  code: z.enum(['CORE', 'TRACK_A_DSA', 'TRACK_B_ENGLISH', 'TRACK_DA']),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  descriptionVi: z.string().min(1),
});
export type Track = z.infer<typeof TrackSchema>;

// 3. Phase
export const PhaseSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().nullable(),
  track: z.string().optional(),
  scope: z.enum(['core-12w', 'extension-post-w12', 'parallel-track']),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
});
export type Phase = z.infer<typeof PhaseSchema>;

// 4. Module
export const ModuleSchema = z.object({
  id: z.string().min(1),
  phaseId: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
});
export type Module = z.infer<typeof ModuleSchema>;

// 5. Skill
export const SkillSchema = z.object({
  id: z.string().min(1),
  phaseId: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  targetRoles: z.array(z.string()),
});
export type Skill = z.infer<typeof SkillSchema>;

// 6. Lesson (27-point pedagogical template)
export const LessonCodeExampleSchema = z.object({
  titleVi: z.string().min(1),
  language: z.enum(['python', 'cpp', 'bash']),
  code: z.string().min(1),
  lineExplanationsVi: z.array(z.string()).min(1),
  expectedOutput: z.string(),
});

export const LessonQuizCheckSchema = z.object({
  id: z.string().min(1),
  questionVi: z.string().min(1),
  optionsVi: z.array(z.string()).min(2),
  correctIndex: z.number().int().nonnegative(),
  explanationVi: z.string().min(1),
});

export const LessonSchema = z.object({
  id: z.string().min(1),
  phaseId: z.string().min(1),
  moduleId: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  estMinutes: z.number().int().positive(),
  skillIds: z.array(z.string()).min(1),
  prerequisites: z.array(z.string()),
  executionRuntime: ExecutionRuntimeEnum,
  requiredPackages: z.array(z.string()).default([]),
  translationStatus: TranslationStatusEnum,
  learningObjectivesVi: z.array(z.string()).min(1),
  whyItMattersVi: z.string().min(1),
  careerRelevanceVi: z.string().min(1),
  quickRecallVi: z.string().min(1),
  everydayAnalogyVi: z.string().min(1),
  technicalDefinitionVi: z.string().min(1),
  stepByStepExplanationMarkdownVi: z.string().min(1),
  workedExampleMarkdownVi: z.string().min(1),
  runnableCodeExample: LessonCodeExampleSchema,
  commonMisconceptionsVi: z.array(z.string()).min(1),
  commonErrorsVi: z.array(z.string()).min(1),
  debuggingInstructionsVi: z.string().min(1),
  guidedPracticeExerciseId: z.string().min(1),
  independentPracticeExerciseIds: z.array(z.string()).min(1),
  quizChecks: z.array(LessonQuizCheckSchema).min(1),
  masteryGateRuleVi: z.string().min(1),
  vocabularyKeys: z.array(z.string()).min(1),
  sourceIds: z.array(z.string()).min(1),
  recommendedReviewActivityVi: z.string().min(1),
  diagramMermaidOrSvgNote: z.string().optional(),
});
export type Lesson = z.infer<typeof LessonSchema>;

// 7. Prerequisite
export const PrerequisiteSchema = z.object({
  fromId: z.string().min(1),
  toId: z.string().min(1),
  kind: z.enum(['LESSON', 'ASSESSMENT_GATE', 'PROJECT_GATE']),
});
export type Prerequisite = z.infer<typeof PrerequisiteSchema>;

// 9. TestCase
export const TestCaseSchema = z.object({
  id: z.string().min(1),
  nameVi: z.string().min(1),
  visibility: z.enum(['VISIBLE', 'HIDDEN']),
  testCode: z.string().min(1),
});
export type TestCase = z.infer<typeof TestCaseSchema>;

// 8. Exercise (L1-L5 + 6-level Authored Hint Ladder)
export const HintLevelSchema = z.object({
  level: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
  ]),
  labelVi: z.string().min(1),
  contentVi: z.string().min(1),
});

export const ExerciseSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  skillIds: z.array(z.string()).min(1),
  level: z.enum(['L1', 'L2', 'L3', 'L4', 'L5']),
  modality: z.enum(['MCQ', 'PREDICT_OUTPUT', 'FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START']),
  titleVi: z.string().min(1),
  promptMarkdownVi: z.string().min(1),
  estMinutes: z.number().int().positive(),
  executionRuntime: ExecutionRuntimeEnum,
  requiredPackages: z.array(z.string()).default([]),
  starterCode: z.string().optional(),
  stdinDefault: z.string().optional(),
  expectedStdout: z.string().optional(),
  optionsVi: z.array(z.string()).optional(),
  correctOptionIndex: z.number().int().nonnegative().optional(),
  testCases: z.array(TestCaseSchema).default([]),
  hints: z.array(HintLevelSchema).length(6),
  referenceSolution: z.string().min(1),
  negativeMutants: z.array(z.string()).optional(),
  variantOfExerciseId: z.string().min(1).optional(),
  explanationVi: z.string().min(1),
  translationStatus: TranslationStatusEnum.optional(),
});
export type Exercise = z.infer<typeof ExerciseSchema>;

// 10. Assessment
export const AssessmentQuestionSchema = z.object({
  id: z.string().min(1),
  domain: z.string().min(1),
  type: z.enum(['SINGLE_CHOICE', 'MULTI_SELECT', 'NUMERIC', 'RUBRIC_SELF_REVIEW', 'CODE_DEBUG']),
  promptMarkdownVi: z.string().min(1),
  codeSnippet: z.string().optional(),
  optionsVi: z.array(z.string()).optional(),
  correctIndex: z.number().int().nonnegative().optional(),
  correctIndices: z.array(z.number().int().nonnegative()).optional(),
  numericAnswer: z.number().optional(),
  numericTolerance: z.number().nonnegative().optional(),
  rubricChecklistVi: z.array(z.string()).optional(),
  requiredPackages: z.array(z.string()).optional(),
  starterCode: z.string().optional(),
  referenceSolution: z.string().optional(),
  testCases: z.array(TestCaseSchema).optional(),
  explanationVi: z.string().min(1),
  points: z.number().positive().default(1),
});
export type AssessmentQuestion = z.infer<typeof AssessmentQuestionSchema>;

export const AssessmentSchema = z.object({
  id: z.string().min(1),
  phaseId: z.string().min(1),
  kind: z.enum(['DIAGNOSTIC', 'MASTERY_GATE']),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  descriptionVi: z.string().min(1),
  estMinutes: z.number().int().positive(),
  passThreshold: z.number().min(0).max(1),
  examModeDefault: z.boolean(),
  skillIds: z.array(z.string()).min(1),
  questions: z.array(AssessmentQuestionSchema),
});
export type Assessment = z.infer<typeof AssessmentSchema>;

// 12. ProjectMilestone
export const ProjectMilestoneSchema = z.object({
  id: z.string().min(1),
  titleVi: z.string().min(1),
  deliverableVi: z.string().min(1),
  verificationCommand: z.string().min(1),
});
export type ProjectMilestone = z.infer<typeof ProjectMilestoneSchema>;

// 11. Project
export const ProjectSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['mini-project', 'portfolio-project', 'research-extension']),
  phaseId: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  summaryVi: z.string().min(1),
  estMinutes: z.number().int().positive(),
  executionRuntime: ExecutionRuntimeEnum,
  hardwareNotesVi: z.string().min(1),
  skillIds: z.array(z.string()).min(1),
  prerequisites: z.array(z.string()),
  milestones: z.array(ProjectMilestoneSchema).min(1),
  rubricVi: z.array(z.string()).min(1),
});
export type Project = z.infer<typeof ProjectSchema>;

// 13. Resource
export const ResourceSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url(),
  finalUrl: z.string().url(),
  redirected: z.boolean(),
  httpStatus: z.number().int(),
  org: z.string().min(1),
  credibility: z.string().min(1),
  chapters: z.array(z.string()),
  difficulty: z.string().min(1),
  estMinutes: z.number().int().positive(),
  license: z.string().min(1),
  linkedLessonIds: z.array(z.string()),
  verifiedAt: z.string().min(1),
});
export type Resource = z.infer<typeof ResourceSchema>;

// 14. GlossaryEntry
export const GlossaryEntrySchema = z.object({
  id: z.string().min(1),
  termEn: z.string().min(1),
  termVi: z.string().min(1),
  category: z.string().min(1),
  definitionVi: z.string().min(1),
  cppAnalogyVi: z.string().optional(),
  exampleCode: z.string().optional(),
  translationStatus: TranslationStatusEnum.optional(),
});
export type GlossaryEntry = z.infer<typeof GlossaryEntrySchema>;

// 15. VocabularyEntry (Track B Technical English)
export const VocabularyEntrySchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  wordEn: z.string().min(1),
  pos: z.string().min(1),
  meaningVi: z.string().min(1),
  contextSentenceEn: z.string().min(1),
  explanationVi: z.string().min(1),
});
export type VocabularyEntry = z.infer<typeof VocabularyEntrySchema>;

// 16. UserProfile
export const DiagnosticResultSchema = z.object({
  assessmentId: z.string().min(1).max(128),
  completedAt: z.string().min(1).max(64),
  durationMinutes: z.number().nonnegative().max(10_000),
  domainScores: z.record(z.string().max(64), z.number().min(0).max(1)),
  aiHabitSelfReport: z.enum(['never', 'occasional', 'frequent', 'always_generate_first']),
  aiDependencyRisk: AiDependencyRiskEnum,
  placements: z.record(z.string().max(64), PlacementDecisionEnum),
  recommendedStartingLessonId: z.string().min(1).max(128),
  estimatedCoreWeeks: z.number().int().positive().max(520),
});
export type DiagnosticResult = z.infer<typeof DiagnosticResultSchema>;

export const MathMicroCheckAnswerSchema = z.union([z.number().finite(), z.string().max(128)]);
export type MathMicroCheckAnswer = z.infer<typeof MathMicroCheckAnswerSchema>;

export const EnglishReadingSummaryEntrySchema = z.object({
  text: z.string().max(MAX_READING_SUMMARY_CHARS),
  updatedAt: z.string().min(1).max(64),
});
export type EnglishReadingSummaryEntry = z.infer<typeof EnglishReadingSummaryEntrySchema>;

export const UserProfileSchema = z.object({
  id: z.literal('learner-primary'),
  displayName: z.string().min(1).max(MAX_SHORT_LABEL_CHARS),
  weeklyBudgetMinutes: z.number().int().min(60).max(420),
  activeCareerTargetId: z.string().min(1).max(128),
  previousAiCareerTargetId: z.string().min(1).max(128).optional(),
  learningPath: LearningPathEnum.optional(),
  mathMicroCheckAnswers: z.record(z.string().max(64), MathMicroCheckAnswerSchema).optional(),
  includeOptionalExtensions: z.boolean().optional(),
  englishReadingSummaries: z
    .record(z.string().min(1).max(64), EnglishReadingSummaryEntrySchema)
    .refine((obj) => Object.keys(obj).length <= 100, {
      message: 'Quá nhiều bản tóm tắt bài đọc trong hồ sơ.',
    })
    .optional(),
  themePreference: z.enum(['system', 'light', 'dark']),
  onboardingCompleted: z.boolean(),
  diagnosticResult: DiagnosticResultSchema.nullable(),
  updatedAt: z.string().min(1).max(64),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

// 17. LessonProgress
export const LessonProgressSchema = z.object({
  lessonId: z.string().min(1).max(128),
  masteryState: MasteryStateEnum,
  viewedAt: z.string().max(64).nullable(),
  completedReading: z.boolean(),
  bookmarked: z.boolean(),
  noteMarkdown: z.string().max(MAX_MARKDOWN_OR_CODE_CHARS),
  passedExerciseIds: z.array(z.string().max(128)).max(200),
  independentSolveExerciseIds: z.array(z.string().max(128)).max(200),
  lastScore: z.number().min(0).max(1).nullable(),
  updatedAt: z.string().min(1).max(64),
});
export type LessonProgress = z.infer<typeof LessonProgressSchema>;

// 18. CodingAttempt
export const CodingAttemptSchema = z.object({
  id: z.string().min(1).max(160),
  exerciseId: z.string().min(1).max(128),
  lessonId: z.string().min(1).max(128),
  code: z.string().max(MAX_MARKDOWN_OR_CODE_CHARS),
  passed: z.boolean(),
  passedTests: z.number().int().nonnegative().max(10_000),
  totalTests: z.number().int().nonnegative().max(10_000),
  stdout: z.string().max(MAX_MARKDOWN_OR_CODE_CHARS),
  stderr: z.string().max(MAX_MARKDOWN_OR_CODE_CHARS),
  maxHintLevelUsed: z.number().int().min(0).max(6),
  usedSolutionReveal: z.boolean(),
  durationMs: z.number().nonnegative().max(3_600_000),
  createdAt: z.string().min(1).max(64),
});
export type CodingAttempt = z.infer<typeof CodingAttemptSchema>;

// 19. AssessmentResult (ISS-17-007 & ISS-07-006: strict runtime flat-value guard + backward-compatible TS Record<string, unknown>)
export const AssessmentAnswerValueSchema = z
  .union([
    z.number().finite(),
    z.string().max(MAX_ASSESSMENT_CODE_ANSWER_CHARS),
    z.array(z.number().finite()).max(64),
    z.boolean(),
    z.null(),
  ])
  .optional();
export type AssessmentAnswerValue = z.infer<typeof AssessmentAnswerValueSchema>;

export const AssessmentAnswersRecordSchema: z.ZodType<Record<string, unknown>> = z
  .record(z.string().min(1).max(128), AssessmentAnswerValueSchema)
  .refine((obj) => Object.keys(obj).length <= 200, {
    message: 'Số lượng câu trả lời trong một bài đánh giá vượt giới hạn cho phép (200).',
  });

export const AssessmentResultSchema = z.object({
  id: z.string().min(1).max(160),
  assessmentId: z.string().min(1).max(128),
  score: z.number().min(0).max(1),
  passed: z.boolean(),
  examMode: z.boolean(),
  domainBreakdown: z.record(z.string().max(64), z.number().min(0).max(1)),
  answers: AssessmentAnswersRecordSchema,
  codeQuestionDigests: z.record(z.string().max(128), z.string().regex(/^[a-f0-9]{64}$/)).optional(),
  completedAt: z.string().min(1).max(64),
});
export type AssessmentResult = z.infer<typeof AssessmentResultSchema>;

// 20. SkillEvidence
export const SkillEvidenceSchema = z.object({
  skillId: z.string().min(1).max(128),
  masteryState: MasteryStateEnum,
  evidenceCount: z.number().int().nonnegative().max(100_000),
  passedAssessmentIds: z.array(z.string().max(128)).max(200),
  independentExerciseIds: z.array(z.string().max(128)).max(2_000),
  completedProjectIds: z.array(z.string().max(128)).max(200),
  updatedAt: z.string().min(1).max(64),
});
export type SkillEvidence = z.infer<typeof SkillEvidenceSchema>;

// 21. StudySession
export const StudySessionSchema = z.object({
  id: z.string().min(1).max(160),
  weekNumber: z.number().int().positive().max(1_000),
  activityRefId: z.string().min(1).max(128),
  minutesSpent: z.number().int().positive().max(420),
  completedAt: z.string().min(1).max(64),
});
export type StudySession = z.infer<typeof StudySessionSchema>;

// 22. ReviewSchedule
export const ReviewScheduleSchema = z.object({
  id: z.string().min(1).max(160),
  itemId: z.string().min(1).max(128),
  itemType: z.enum(['LESSON', 'EXERCISE', 'VOCABULARY']),
  titleVi: z.string().min(1).max(500),
  dueAt: z.string().min(1).max(64),
  intervalDays: z.number().int().positive().max(36_500),
  easeFactor: z.number().min(1.3).max(3.0),
  repetitions: z.number().int().nonnegative().max(10_000),
  lapses: z.number().int().nonnegative().max(10_000),
  lastReviewedAt: z.string().max(64).nullable(),
});
export type ReviewSchedule = z.infer<typeof ReviewScheduleSchema>;

// 23. CareerRequirement
export const CareerRequirementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  epistemic_status: z.enum([
    'VERIFIED_MANDATORY',
    'VERIFIED_PREFERRED',
    'HISTORICAL',
    'INFERRED_PREPARATION',
    'UNKNOWN_UNVERIFIED',
  ]),
  priority: z.enum(['mandatory', 'recommended']),
  why_it_matters: z.string().min(1),
  skillIds: z.array(z.string()),
  lessonIds: z.array(z.string()),
  assessmentIds: z.array(z.string()),
  projectIds: z.array(z.string()),
  portfolio_evidence: z.string().min(1),
  source_url: z.string().url(),
  source_note: z.string().min(1),
  verified_at: z.string().min(1),
});
export type CareerRequirement = z.infer<typeof CareerRequirementSchema>;

// 24. CurriculumVersion
export const CurriculumVersionSchema = z.object({
  id: z.literal('active-curriculum'),
  curriculumVersion: z.string().min(1).max(64),
  graphSchemaVersion: z.number().int().positive().max(1_000),
  dbSchemaVersion: z.number().int().positive().max(1_000),
  updatedAt: z.string().min(1).max(64),
});
export type CurriculumVersion = z.infer<typeof CurriculumVersionSchema>;

// 25. ProjectMilestoneProgress
export const ProjectMilestoneProgressSchema = z.object({
  id: z.string().min(1).max(200),
  projectId: z.string().min(1).max(128),
  milestoneId: z.string().min(1).max(128),
  completed: z.boolean(),
  completedAt: z.string().min(1).max(64),
});
export type ProjectMilestoneProgress = z.infer<typeof ProjectMilestoneProgressSchema>;

// 26. ExerciseInteractionState
export const ExerciseInteractionStateSchema = z.object({
  exerciseId: z.string().min(1).max(128),
  lessonId: z.string().min(1).max(128),
  maxHintLevelRevealed: z.number().int().min(0).max(6),
  usedSolutionReveal: z.boolean(),
  wrongChoiceAttempts: z.number().int().nonnegative().max(100_000).default(0),
  draftCode: z.string().max(MAX_MARKDOWN_OR_CODE_CHARS).optional(),
  updatedAt: z.string().min(1).max(64),
});
export type ExerciseInteractionState = z.infer<typeof ExerciseInteractionStateSchema>;

// 27. ProjectReferenceReveal
export const ProjectReferenceRevealSchema = z.object({
  projectId: z.string().min(1).max(128),
  unlocked: z.boolean(),
  unlockedAt: z.string().min(1).max(64),
});
export type ProjectReferenceReveal = z.infer<typeof ProjectReferenceRevealSchema>;

// 28. CompletedProjectRecord
export const CompletedProjectRecordSchema = z.object({
  id: z.string().min(1).max(128),
  completedAt: z.string().min(1).max(64),
  notesVi: z.string().max(MAX_MARKDOWN_OR_CODE_CHARS),
});
export type CompletedProjectRecordSpec = z.infer<typeof CompletedProjectRecordSchema>;

// Backup Export / Import Bundle Schema (v1 backwards-compatible with field & array size bounds)
export const BackupExportBundleSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  exportedAt: z.string().min(1).max(64),
  curriculumVersion: CurriculumVersionSchema,
  userProfile: UserProfileSchema,
  lessonProgress: z.array(LessonProgressSchema).max(2_000),
  codingAttempts: z.array(CodingAttemptSchema).max(25_000),
  assessmentResults: z.array(AssessmentResultSchema).max(5_000),
  skillEvidence: z.array(SkillEvidenceSchema).max(2_000),
  studySessions: z.array(StudySessionSchema).max(20_000),
  reviewSchedules: z.array(ReviewScheduleSchema).max(10_000),
  completedProjectIds: z.array(z.string().min(1).max(128)).max(500).default([]),
  completedProjects: z.array(CompletedProjectRecordSchema).max(500).default([]),
  projectMilestones: z.array(ProjectMilestoneProgressSchema).max(5_000).default([]),
  exerciseStates: z.array(ExerciseInteractionStateSchema).max(5_000).default([]),
  projectReveals: z.array(ProjectReferenceRevealSchema).max(500).default([]),
});
export type BackupExportBundle = z.infer<typeof BackupExportBundleSchema>;
