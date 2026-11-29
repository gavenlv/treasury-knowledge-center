import type {
  AdminStats,
  AuthResponse,
  AttemptResult,
  AttemptRunner,
  BadgeDto,
  CertificationCard,
  CertificationDetail,
  LessonDetail,
  ModuleDetail,
  Overview,
  PracticeCheckResponse,
  ProgressCheckResponse,
  SearchResponse,
  StartAttemptResponse,
  StudioCertification,
  StudioCertificationInput,
  StudioContent,
  StudioLesson,
  StudioLessonInput,
  StudioModule,
  StudioModuleInput,
  StudioQuestion,
  StudioQuestionInput,
  StudioStatus,
  StudioTrack,
  StudioTrackInput,
  TrackCard,
  TrackDetail,
  User,
} from './types'

const TOKEN_KEY = 'tkc.token'
const API_BASE = '/api'

let token: string | null = typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY)

export const authEvents = new EventTarget()

export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export function getToken(): string | null {
  return token
}

export function setToken(value: string | null) {
  token = value
  if (value) {
    window.localStorage.setItem(TOKEN_KEY, value)
  } else {
    window.localStorage.removeItem(TOKEN_KEY)
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  headers.set('Accept', 'application/json')
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, 'network_error', 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 401 && path !== '/auth/login') {
    authEvents.dispatchEvent(new Event('unauthorized'))
  }

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.'
    let code = 'request_failed'
    let fields: Record<string, string> = {}
    try {
      const body = await response.json()
      message = body.message ?? message
      code = body.code ?? code
      fields = body.fields ?? {}
    } catch {
      // keep the generic message
    }
    throw new ApiError(response.status, code, message, fields)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

function jsonBody(value: unknown): RequestInit {
  return { method: 'POST', body: JSON.stringify(value) }
}

function patchBody(value: unknown): RequestInit {
  return { method: 'PATCH', body: JSON.stringify(value) }
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthResponse>('/auth/login', jsonBody({ email, password })),
    me: () => request<User>('/auth/me'),
  },
  tracks: {
    list: () => request<TrackCard[]>('/tracks'),
    get: (code: string) => request<TrackDetail>(`/tracks/${code}`),
  },
  modules: {
    get: (id: string) => request<ModuleDetail>(`/modules/${id}`),
  },
  lessons: {
    get: (id: string) => request<LessonDetail>(`/lessons/${id}`),
    checkPractice: (id: string, answers: { questionId: string; selected: string[] }[]) =>
      request<PracticeCheckResponse>(`/lessons/${id}/practice/check`, jsonBody({ answers })),
    complete: (id: string) =>
      request<ProgressCheckResponse>(`/lessons/${id}/complete`, { method: 'POST' }),
  },
  overview: () => request<Overview>('/me/overview'),
  badges: () => request<BadgeDto[]>('/me/badges'),
  search: (query: string) => request<SearchResponse>(`/search?q=${encodeURIComponent(query)}`),
  certifications: {
    list: () => request<CertificationCard[]>('/certifications'),
    get: (id: string) => request<CertificationDetail>(`/certifications/${id}`),
    start: (id: string) => request<StartAttemptResponse>(`/certifications/${id}/attempts`, { method: 'POST' }),
  },
  attempts: {
    get: (id: string) => request<AttemptRunner>(`/attempts/${id}`),
    submit: (id: string, answers: { questionId: string; selected: string[] }[]) =>
      request<AttemptResult>(`/attempts/${id}/submit`, jsonBody({ answers })),
    result: (id: string) => request<AttemptResult>(`/attempts/${id}/result`),
  },
  admin: {
    stats: (department?: string) => {
      const suffix = department ? `?department=${encodeURIComponent(department)}` : ''
      return request<AdminStats>(`/admin/stats${suffix}`)
    },
  },
  studio: {
    content: () => request<StudioContent>('/studio/content'),
    createTrack: (body: StudioTrackInput) => request<StudioTrack>('/studio/tracks', jsonBody(body)),
    updateTrack: (id: string, body: StudioTrackInput) =>
      request<StudioTrack>(`/studio/tracks/${id}`, patchBody(body)),
    createModule: (trackId: string, body: StudioModuleInput) =>
      request<StudioModule>(`/studio/tracks/${trackId}/modules`, jsonBody(body)),
    updateModule: (id: string, body: StudioModuleInput) =>
      request<StudioModule>(`/studio/modules/${id}`, patchBody(body)),
    createLesson: (moduleId: string, body: StudioLessonInput) =>
      request<StudioLesson>(`/studio/modules/${moduleId}/lessons`, jsonBody(body)),
    updateLesson: (id: string, body: StudioLessonInput) =>
      request<StudioLesson>(`/studio/lessons/${id}`, patchBody(body)),
    createCertification: (body: StudioCertificationInput) =>
      request<StudioCertification>('/studio/certifications', jsonBody(body)),
    updateCertification: (id: string, body: StudioCertificationInput) =>
      request<StudioCertification>(`/studio/certifications/${id}`, patchBody(body)),
    setStatus: (resource: 'tracks' | 'modules' | 'lessons' | 'certifications', id: string, status: StudioStatus) =>
      request<{ id: string; resource: string; status: StudioStatus }>(
        `/studio/${resource}/${id}/status`,
        patchBody({ status }),
      ),
    practiceQuestions: (lessonId: string) =>
      request<StudioQuestion[]>(`/studio/lessons/${lessonId}/questions`),
    createPracticeQuestion: (lessonId: string, body: StudioQuestionInput) =>
      request<StudioQuestion>(`/studio/lessons/${lessonId}/questions`, jsonBody(body)),
    examQuestions: (certificationId: string) =>
      request<StudioQuestion[]>(`/studio/certifications/${certificationId}/questions`),
    createExamQuestion: (certificationId: string, body: StudioQuestionInput) =>
      request<StudioQuestion>(`/studio/certifications/${certificationId}/questions`, jsonBody(body)),
    updateQuestion: (id: string, body: StudioQuestionInput) =>
      request<StudioQuestion>(`/studio/questions/${id}`, patchBody(body)),
  },
}
