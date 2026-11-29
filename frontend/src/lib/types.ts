export type Role = 'LEARNER' | 'PUBLISHER' | 'ADMIN'

export interface User {
  id: string
  email: string
  displayName: string
  department: string
  team?: string | null
  jobTitle?: string | null
  role: Role
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: User
}

export interface VideoDto {
  title: string
  url: string
  speaker: string
  duration?: string | null
  summary?: string | null
  titleZh?: string | null
  summaryZh?: string | null
}

export interface CertificationBrief {
  id: string
  code: string
  version: string
  title: string
  passScore: number
  questionCount: number
  durationMinutes: number
  validMonths: number
  status: string
  titleZh?: string | null
}

export interface TrackCard {
  id: string
  code: string
  name: string
  tagline: string
  description: string
  accent: 'gold' | 'azure' | 'mint' | string
  icon: string
  moduleCount: number
  lessonCount: number
  completedLessons: number
  progressPercent: number
  nameZh?: string | null
  taglineZh?: string | null
  descriptionZh?: string | null
}

export interface ModuleCard {
  id: string
  code: string
  title: string
  summary: string
  level: string
  estimatedMinutes: number
  lessonCount: number
  completedLessons: number
  progressPercent: number
  certification?: CertificationBrief | null
  titleZh?: string | null
  summaryZh?: string | null
}

export interface TrackDetail {
  track: TrackCard
  modules: ModuleCard[]
}

export interface LessonCard {
  id: string
  title: string
  subtitle?: string | null
  estimatedMinutes: number
  level: string
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
  hasVideo: boolean
  videoSpeaker?: string | null
  practiceCount: number
  practiceScore: number
  practiceTotal: number
  titleZh?: string | null
  subtitleZh?: string | null
}

export interface ModuleDetail {
  id: string
  code: string
  title: string
  summary: string
  description: string
  level: string
  estimatedMinutes: number
  trackCode: string
  trackName: string
  trackAccent: string
  outcomes: string[]
  videos: VideoDto[]
  lessons: LessonCard[]
  certification?: CertificationBrief | null
  progressPercent: number
  titleZh?: string | null
  summaryZh?: string | null
  descriptionZh?: string | null
  outcomesZh?: string[] | null
  trackNameZh?: string | null
}

export interface AnswerOption {
  id: string
  text: string
  textZh?: string | null
}

export interface PracticeQuestion {
  id: string
  prompt: string
  options: AnswerOption[]
  difficulty: string
  promptZh?: string | null
}

export interface LessonDetail {
  id: string
  moduleId: string
  moduleTitle: string
  moduleCode: string
  trackCode: string
  trackName: string
  trackAccent: string
  title: string
  subtitle?: string | null
  contentMd: string
  video?: VideoDto | null
  keyTakeaways: string[]
  estimatedMinutes: number
  level: string
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
  practiceScore: number
  practiceTotal: number
  practiceQuestions: PracticeQuestion[]
  lessonIndex: number
  lessonCount: number
  previousLessonId?: string | null
  nextLessonId?: string | null
  moduleTitleZh?: string | null
  trackNameZh?: string | null
  titleZh?: string | null
  subtitleZh?: string | null
  contentMdZh?: string | null
  keyTakeawaysZh?: string[] | null
}

export interface AnswerInput {
  questionId: string
  selected: string[]
}

export interface QuestionFeedback {
  questionId: string
  correct: boolean
  correctOptions: string[]
  explanation?: string | null
  explanationZh?: string | null
}

export interface PracticeCheckResponse {
  score: number
  total: number
  allCorrect: boolean
  results: QuestionFeedback[]
}

export interface ProgressCheckResponse {
  status: string
  practiceScore: number
  practiceTotal: number
  completedAt?: string | null
}

export interface UserCertState {
  eligible: boolean
  ineligibleReason?: string | null
  passed: boolean
  expired: boolean
  superseded: boolean
  bestScore?: number | null
  badgeExpiresAt?: string | null
  activeAttemptId?: string | null
}

export interface CertificationCard {
  id: string
  code: string
  version: string
  title: string
  description: string
  moduleTitle: string
  moduleId?: string | null
  trackCode?: string | null
  trackName?: string | null
  trackAccent?: string | null
  passScore: number
  questionCount: number
  durationMinutes: number
  validMonths: number
  status: string
  level?: string | null
  userState: UserCertState
  titleZh?: string | null
  descriptionZh?: string | null
  moduleTitleZh?: string | null
  trackNameZh?: string | null
}

export interface AttemptBrief {
  id: string
  startedAt: string
  submittedAt?: string | null
  score?: number | null
  passed?: boolean | null
  status: string
}

export interface CertificationDetail {
  certification: CertificationCard
  rules: string[]
  history: AttemptBrief[]
}

export interface StartAttemptResponse {
  attemptId: string
  certificationTitle: string
  certificationVersion: string
  startedAt: string
  expiresAt: string
  questionCount: number
  durationMinutes: number
}

export interface LearningSource {
  lessonId?: string | null
  lessonTitle?: string | null
  lessonTitleZh?: string | null
  moduleId?: string | null
  moduleTitle?: string | null
  moduleTitleZh?: string | null
}

export interface ExamQuestion {
  id: string
  prompt: string
  options: AnswerOption[]
  difficulty: string
  promptZh?: string | null
  source?: LearningSource | null
}

export interface AttemptRunner {
  attemptId: string
  certificationTitle: string
  certificationVersion: string
  durationMinutes: number
  passScore: number
  expiresAt: string
  questions: ExamQuestion[]
  certificationTitleZh?: string | null
}

export interface ExamQuestionResult {
  questionId: string
  prompt: string
  options: AnswerOption[]
  selected: string[]
  correctOptions: string[]
  correct: boolean
  explanation?: string | null
  promptZh?: string | null
  explanationZh?: string | null
}

export interface BadgeDto {
  id: string
  certificationCode: string
  certificationTitle: string
  version: string
  moduleTitle?: string | null
  trackCode?: string | null
  score: number
  issuedAt: string
  expiresAt: string
  status: 'ACTIVE' | 'SUPERSEDED' | 'EXPIRED' | string
  certificationTitleZh?: string | null
  moduleTitleZh?: string | null
}

export interface AttemptResult {
  attemptId: string
  certificationCode: string
  certificationVersion: string
  certificationTitle: string
  score: number
  correctCount: number
  questionCount: number
  passed: boolean
  passScore: number
  submittedAt: string
  results: ExamQuestionResult[]
  badge?: BadgeDto | null
  certificationTitleZh?: string | null
}

export interface OverviewStats {
  lessonsCompleted: number
  lessonsTotal: number
  activeBadges: number
  modulesStarted: number
  certificationsAvailable: number
}

export interface ContinueItem {
  lessonId: string
  lessonTitle: string
  moduleId: string
  moduleTitle: string
  trackCode: string
  trackName: string
  trackAccent: string
  progressPercent: number
  status: string
  lessonTitleZh?: string | null
  moduleTitleZh?: string | null
}

export interface ExpiringBadge {
  certificationTitle: string
  version: string
  expiresAt: string
  daysLeft: number
  certificationTitleZh?: string | null
}

export interface Overview {
  user: User
  stats: OverviewStats
  continueLearning: ContinueItem[]
  badges: BadgeDto[]
  expiringSoon: ExpiringBadge[]
  certifications: CertificationCard[]
}

export interface SearchHit {
  type: 'lesson' | 'module' | 'certification' | string
  title: string
  titleZh?: string | null
  snippet?: string | null
  snippetZh?: string | null
  moduleId?: string | null
  moduleCode?: string | null
  moduleTitle?: string | null
  moduleTitleZh?: string | null
  trackName?: string | null
  trackNameZh?: string | null
  lessonId?: string | null
  certificationId?: string | null
  level?: string | null
}

export interface SearchResponse {
  query: string
  hits: SearchHit[]
}

export interface AdminKpis {
  learners: number
  activeBadges: number
  expiringSoon: number
  totalAttempts: number
  passRate: number
  certifiedLearners: number
}

export interface AdminGroupRow {
  department: string
  team: string
  learners: number
  certified: number
  badges: number
  attempts: number
  passRate: number
  expiring: number
}

export interface AdminCertificationRow {
  id: string
  code: string
  title: string
  version: string
  issued: number
  attempts: number
  passRate: number
  active: boolean
  titleZh?: string | null
}

export interface AdminExpiringRow {
  userName: string
  department: string
  team: string
  certificationTitle: string
  version: string
  expiresAt: string
  daysLeft: number
  certificationTitleZh?: string | null
}

export interface AdminAttemptRow {
  id: string
  userName: string
  department: string
  team: string
  certificationTitle: string
  version: string
  score: number
  passed: boolean
  submittedAt: string
  certificationTitleZh?: string | null
}

export interface AdminStats {
  kpis: AdminKpis
  groups: AdminGroupRow[]
  certifications: AdminCertificationRow[]
  expiringSoon: AdminExpiringRow[]
  recentAttempts: AdminAttemptRow[]
  departments: string[]
  departmentFilter: string
}

export type StudioStatus = 'ACTIVE' | 'DRAFT' | 'RETIRED'

export interface StudioLesson {
  id: string
  title: string
  titleZh?: string | null
  subtitle?: string | null
  subtitleZh?: string | null
  contentMd: string
  contentMdZh?: string | null
  level: string
  estimatedMinutes: number
  sortOrder: number
  status: StudioStatus
  keyTakeaways?: string[] | null
  keyTakeawaysZh?: string[] | null
  videoTitle?: string | null
  videoUrl?: string | null
  videoSpeaker?: string | null
  videoSummary?: string | null
  videoTitleZh?: string | null
  videoSummaryZh?: string | null
}

export interface StudioModule {
  id: string
  code: string
  title: string
  titleZh?: string | null
  summary?: string | null
  summaryZh?: string | null
  description?: string | null
  descriptionZh?: string | null
  level: string
  estimatedMinutes: number
  sortOrder: number
  status: StudioStatus
  outcomes?: string[] | null
  outcomesZh?: string[] | null
  lessons: StudioLesson[]
}

export interface StudioTrack {
  id: string
  code: string
  name: string
  nameZh?: string | null
  tagline?: string | null
  taglineZh?: string | null
  description?: string | null
  descriptionZh?: string | null
  accent?: string | null
  icon?: string | null
  sortOrder: number
  status: StudioStatus
  modules: StudioModule[]
}

export interface StudioCertification {
  id: string
  code: string
  version: string
  title: string
  titleZh?: string | null
  description?: string | null
  descriptionZh?: string | null
  moduleId?: string | null
  moduleTitle?: string | null
  passScore: number
  questionCount: number
  durationMinutes: number
  validMonths: number
  level?: string | null
  lifecycleStatus: StudioStatus
  sortOrder: number
  questionBankSize: number
}

export interface StudioContent {
  tracks: StudioTrack[]
  certifications: StudioCertification[]
}

export interface StudioQuestion {
  id: string
  prompt: string
  promptZh?: string | null
  options: AnswerOption[]
  optionsZh?: AnswerOption[] | null
  correctOptions: string[]
  explanation?: string | null
  explanationZh?: string | null
  difficulty: string
  sortOrder: number
  sourceLessonId?: string | null
}

export interface StudioTrackInput {
  code?: string
  name?: string
  nameZh?: string | null
  tagline?: string | null
  taglineZh?: string | null
  description?: string | null
  descriptionZh?: string | null
  accent?: string | null
  icon?: string | null
  sortOrder?: number
}

export interface StudioModuleInput {
  code?: string
  title?: string
  titleZh?: string | null
  summary?: string | null
  summaryZh?: string | null
  description?: string | null
  descriptionZh?: string | null
  level?: string
  estimatedMinutes?: number
  sortOrder?: number
  outcomes?: string[]
  outcomesZh?: string[]
}

export interface StudioLessonInput {
  title?: string
  titleZh?: string | null
  subtitle?: string | null
  subtitleZh?: string | null
  contentMd?: string
  contentMdZh?: string | null
  level?: string
  estimatedMinutes?: number
  sortOrder?: number
  keyTakeaways?: string[]
  keyTakeawaysZh?: string[]
  videoTitle?: string | null
  videoUrl?: string | null
  videoSpeaker?: string | null
  videoSummary?: string | null
  videoTitleZh?: string | null
  videoSummaryZh?: string | null
}

export interface StudioCertificationInput {
  code?: string
  version?: string
  title?: string
  titleZh?: string | null
  description?: string | null
  descriptionZh?: string | null
  moduleId?: string
  passScore?: number
  questionCount?: number
  durationMinutes?: number
  validMonths?: number
  level?: string | null
  sortOrder?: number
}

export interface StudioQuestionInput {
  prompt?: string
  promptZh?: string | null
  explanation?: string | null
  explanationZh?: string | null
  options?: AnswerOption[]
  optionsZh?: AnswerOption[]
  correctOptions?: string[]
  difficulty?: string
  sortOrder?: number
  sourceLessonId?: string | null
}
