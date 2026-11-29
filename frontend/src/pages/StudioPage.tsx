import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Award,
  BookOpen,
  Check,
  FileText,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { ApiError, api } from '../lib/api'
import type {
  AnswerOption,
  StudioCertification,
  StudioContent,
  StudioLesson,
  StudioModule,
  StudioQuestion,
  StudioQuestionInput,
  StudioStatus,
  StudioTrack,
} from '../lib/types'
import { Modal } from '../components/Modal'
import { InlineError } from '../components/Ui'
import { cn } from '../lib/ui'

type Tab = 'content' | 'certifications'
type Selection = { type: 'track' | 'module' | 'lesson'; id: string }
type CreateKind = 'track' | 'module' | 'lesson' | 'certification' | null

function statusLabel(status: StudioStatus, t: (value: string) => string) {
  if (status === 'ACTIVE') return t('Published')
  if (status === 'DRAFT') return t('Draft')
  return t('Retired')
}

function StatusPill({ status }: { status: StudioStatus }) {
  const { t } = useI18n()
  return (
    <span
      className={cn(
        'chip',
        status === 'ACTIVE' ? 'chip-mint' : status === 'DRAFT' ? 'chip-gold' : 'chip-rose',
      )}
    >
      {statusLabel(status, t)}
    </span>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

export function StudioPage() {
  const { t } = useI18n()
  const [content, setContent] = useState<StudioContent | null>(null)
  const [tab, setTab] = useState<Tab>('content')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [certificationId, setCertificationId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [create, setCreate] = useState<CreateKind>(null)

  const load = useCallback(async () => {
    try {
      setContent(await api.studio.content())
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('Unable to load content.'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  const selectedTrack = useMemo(
    () => (selection?.type === 'track' ? content?.tracks.find((track) => track.id === selection.id) : undefined),
    [content, selection],
  )
  const selectedModule = useMemo(
    () => (selection?.type === 'module' ? findModule(content, selection) : undefined),
    [content, selection],
  )
  const selectedLesson = useMemo(
    () => findLesson(content, selection),
    [content, selection],
  )
  const selectedCertification = useMemo(
    () => content?.certifications.find((certification) => certification.id === certificationId),
    [content, certificationId],
  )

  const saved = async (message = t('Saved')) => {
    setNotice(message)
    setError(null)
    await load()
  }

  const failed = (err: unknown) => {
    setNotice(null)
    setError(err instanceof ApiError ? err.message : t('Could not save. Check the required fields.'))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">{t('Publisher studio')}</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{t('Publisher studio')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {t('Edit and publish courses, certifications and question banks.')}
          </p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => void load()}>
          <RefreshCw className="size-4" />
          {t('Refresh')}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-mint/30 bg-mint-soft px-4 py-3 text-sm font-medium text-mint">
          {notice}
        </div>
      )}
      <InlineError message={error} />

      <div className="flex gap-2 border-b border-line">
        <button
          type="button"
          onClick={() => setTab('content')}
          className={cn(
            'inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold transition',
            tab === 'content' ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink',
          )}
        >
          <BookOpen className="size-4" />
          {t('Learning content')}
        </button>
        <button
          type="button"
          onClick={() => setTab('certifications')}
          className={cn(
            'inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold transition',
            tab === 'certifications' ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink',
          )}
        >
          <Award className="size-4" />
          {t('Certifications & questions')}
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-sm text-muted">{t('Loading…')}</div>
      ) : tab === 'content' ? (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <aside className="rounded-2xl border border-line bg-surface p-3">
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="eyebrow">{t('Learning content')}</span>
              <button type="button" className="btn btn-ghost px-2 py-1 text-xs" onClick={() => setCreate('track')}>
                <Plus className="size-3.5" />
                {t('New track')}
              </button>
            </div>
            <div className="space-y-1">
              {content?.tracks.map((track) => (
                <div key={track.id}>
                  <button
                    type="button"
                    onClick={() => setSelection({ type: 'track', id: track.id })}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold transition',
                      selection?.type === 'track' && selection.id === track.id
                        ? 'bg-paper-deep text-ink'
                        : 'text-ink/80 hover:bg-paper',
                    )}
                  >
                    <Layers className="size-3.5 text-brand" />
                    <span className="min-w-0 flex-1 truncate">{track.name}</span>
                    <StatusPill status={track.status} />
                  </button>
                  <div className="ml-4 border-l border-line pl-2">
                    {track.modules.map((module) => (
                      <div key={module.id}>
                        <button
                          type="button"
                          onClick={() => setSelection({ type: 'module', id: module.id })}
                          className={cn(
                            'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[0.8rem] font-medium transition',
                            selection?.type === 'module' && selection.id === module.id
                              ? 'bg-paper-deep text-ink'
                              : 'text-muted hover:bg-paper hover:text-ink',
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">{module.title}</span>
                          <StatusPill status={module.status} />
                        </button>
                        {module.lessons.map((lesson) => (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => setSelection({ type: 'lesson', id: lesson.id })}
                            className={cn(
                              'ml-3 flex w-[calc(100%-0.75rem)] items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[0.76rem] transition',
                              selection?.type === 'lesson' && selection.id === lesson.id
                                ? 'bg-paper-deep text-ink'
                                : 'text-muted/80 hover:bg-paper hover:text-ink',
                            )}
                          >
                            <FileText className="size-3" />
                            <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                            <StatusPill status={lesson.status} />
                          </button>
                        ))}
                        {selection?.type === 'module' && selection.id === module.id && (
                          <button
                            type="button"
                            className="ml-3 mt-1 inline-flex items-center gap-1 text-[0.7rem] font-semibold text-brand"
                            onClick={() => setCreate('lesson')}
                          >
                            <Plus className="size-3" />
                            {t('New lesson')}
                          </button>
                        )}
                      </div>
                    ))}
                    {selection?.type === 'track' && selection.id === track.id && (
                      <button
                        type="button"
                        className="mt-1 inline-flex items-center gap-1 text-[0.7rem] font-semibold text-brand"
                        onClick={() => setCreate('module')}
                      >
                        <Plus className="size-3" />
                        {t('New module')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <section className="rounded-2xl border border-line bg-surface p-5">
            {!selection && (
              <p className="text-sm text-muted">{t('Select a track, module or lesson to edit.')}</p>
            )}
            {selectedTrack && (
              <TrackEditor
                track={selectedTrack}
                onSaved={() => void saved()}
                onError={failed}
              />
            )}
            {selectedModule && (
              <ModuleEditor
                module={selectedModule}
                onSaved={() => void saved()}
                onError={failed}
              />
            )}
            {selectedLesson && (
              <LessonEditor
                lesson={selectedLesson}
                onSaved={() => void saved()}
                onError={failed}
              />
            )}
          </section>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <aside className="rounded-2xl border border-line bg-surface p-3">
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="eyebrow">{t('Certifications & questions')}</span>
              <button
                type="button"
                className="btn btn-ghost px-2 py-1 text-xs"
                onClick={() => setCreate('certification')}
              >
                <Plus className="size-3.5" />
                {t('New certification')}
              </button>
            </div>
            <div className="space-y-1">
              {content?.certifications.map((certification) => (
                <button
                  key={certification.id}
                  type="button"
                  onClick={() => setCertificationId(certification.id)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition',
                    certificationId === certification.id
                      ? 'bg-paper-deep text-ink'
                      : 'text-ink/80 hover:bg-paper',
                  )}
                >
                  <ShieldCheck className="size-3.5 text-brand" />
                  <span className="min-w-0 flex-1 truncate">{certification.title}</span>
                  <span className="text-[0.65rem] text-muted">{certification.questionBankSize}</span>
                  <StatusPill status={certification.lifecycleStatus} />
                </button>
              ))}
            </div>
          </aside>

          <section className="rounded-2xl border border-line bg-surface p-5">
            {!selectedCertification && (
              <p className="text-sm text-muted">{t('Select a certification to edit.')}</p>
            )}
            {selectedCertification && (
              <CertificationEditor
                certification={selectedCertification}
                onSaved={() => void saved()}
                onError={failed}
              />
            )}
          </section>
        </div>
      )}

      <CreateDialog
        kind={create}
        content={content}
        selection={selection}
        onClose={() => setCreate(null)}
        onCreated={async (created) => {
          setCreate(null)
          await load()
          if (created.type === 'track') setSelection({ type: 'track', id: created.id })
          if (created.type === 'module') setSelection({ type: 'module', id: created.id })
          if (created.type === 'lesson') setSelection({ type: 'lesson', id: created.id })
          if (created.type === 'certification') setCertificationId(created.id)
          setNotice(t('Saved'))
        }}
        onError={failed}
      />
    </div>
  )
}

function findModule(content: StudioContent | null, selection: Selection | null): StudioModule | undefined {
  if (!content || !selection) return undefined
  if (selection.type === 'module') {
    for (const track of content.tracks) {
      const module = track.modules.find((item) => item.id === selection.id)
      if (module) return module
    }
  }
  if (selection.type === 'lesson') {
    for (const track of content.tracks) {
      for (const module of track.modules) {
        if (module.lessons.some((lesson) => lesson.id === selection.id)) return module
      }
    }
  }
  return undefined
}

function findLesson(content: StudioContent | null, selection: Selection | null): StudioLesson | undefined {
  if (!content || !selection || selection.type !== 'lesson') return undefined
  for (const track of content.tracks) {
    for (const module of track.modules) {
      const lesson = module.lessons.find((item) => item.id === selection.id)
      if (lesson) return lesson
    }
  }
  return undefined
}

function EditorActions({
  status,
  saving,
  onSave,
  onStatus,
}: {
  status: StudioStatus
  saving: boolean
  onSave: () => void
  onStatus: (status: StudioStatus) => void
}) {
  const { t } = useI18n()
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
      <button type="button" className="btn btn-brand" onClick={onSave} disabled={saving}>
        <Check className="size-4" />
        {saving ? t('Saving…') : t('Save')}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onStatus('ACTIVE')}
        disabled={saving || status === 'ACTIVE'}
      >
        {t('Publish')}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onStatus('DRAFT')}
        disabled={saving || status === 'DRAFT'}
      >
        {t('Move to draft')}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onStatus('RETIRED')}
        disabled={saving || status === 'RETIRED'}
      >
        {t('Retire')}
      </button>
      <span className="ml-auto">
        <StatusPill status={status} />
      </span>
    </div>
  )
}

function useEditorState<T>(source: T, build: (value: T) => Record<string, string>) {
  const [form, setForm] = useState<Record<string, string>>(() => build(source))
  useEffect(() => {
    setForm(build(source))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source])
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }))
  return { form, update }
}

function TrackEditor({ track, onSaved, onError }: {
  track: StudioTrack
  onSaved: () => void
  onError: (err: unknown) => void
}) {
  const { t } = useI18n()
  const { form, update } = useEditorState(track, (value) => ({
    name: value.name,
    nameZh: value.nameZh ?? '',
    tagline: value.tagline ?? '',
    taglineZh: value.taglineZh ?? '',
    description: value.description ?? '',
    descriptionZh: value.descriptionZh ?? '',
    sortOrder: String(value.sortOrder),
  }))
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await api.studio.updateTrack(track.id, {
        name: form.name,
        nameZh: form.nameZh,
        tagline: form.tagline,
        taglineZh: form.taglineZh,
        description: form.description,
        descriptionZh: form.descriptionZh,
        sortOrder: Number(form.sortOrder) || track.sortOrder,
      })
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: StudioStatus) => {
    setSaving(true)
    try {
      await api.studio.setStatus('tracks', track.id, status)
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="eyebrow">{t('Learning path')}</span>
        <span className="text-xs text-muted">{track.code}</span>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label={t('Name')}>
          <input className="input" value={form.name} onChange={(event) => update('name', event.target.value)} />
        </Field>
        <Field label={t('Name (Chinese)')}>
          <input className="input" value={form.nameZh} onChange={(event) => update('nameZh', event.target.value)} />
        </Field>
        <Field label={t('Tagline')}>
          <input className="input" value={form.tagline} onChange={(event) => update('tagline', event.target.value)} />
        </Field>
        <Field label={t('Tagline (Chinese)')}>
          <input className="input" value={form.taglineZh} onChange={(event) => update('taglineZh', event.target.value)} />
        </Field>
        <Field label={t('Description')}>
          <textarea className="input min-h-24" value={form.description}
            onChange={(event) => update('description', event.target.value)} />
        </Field>
        <Field label={t('Description (Chinese)')}>
          <textarea className="input min-h-24" value={form.descriptionZh}
            onChange={(event) => update('descriptionZh', event.target.value)} />
        </Field>
        <Field label={t('Sort order')}>
          <input className="input" type="number" value={form.sortOrder}
            onChange={(event) => update('sortOrder', event.target.value)} />
        </Field>
      </div>
      <EditorActions status={track.status} saving={saving} onSave={() => void save()} onStatus={(value) => void setStatus(value)} />
    </div>
  )
}

function ModuleEditor({ module, onSaved, onError }: {
  module: StudioModule
  onSaved: () => void
  onError: (err: unknown) => void
}) {
  const { t } = useI18n()
  const { form, update } = useEditorState(module, (value) => ({
    title: value.title,
    titleZh: value.titleZh ?? '',
    summary: value.summary ?? '',
    summaryZh: value.summaryZh ?? '',
    description: value.description ?? '',
    descriptionZh: value.descriptionZh ?? '',
    level: value.level,
    estimatedMinutes: String(value.estimatedMinutes),
    sortOrder: String(value.sortOrder),
  }))
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await api.studio.updateModule(module.id, {
        title: form.title,
        titleZh: form.titleZh,
        summary: form.summary,
        summaryZh: form.summaryZh,
        description: form.description,
        descriptionZh: form.descriptionZh,
        level: form.level,
        estimatedMinutes: Number(form.estimatedMinutes) || module.estimatedMinutes,
        sortOrder: Number(form.sortOrder) || module.sortOrder,
      })
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: StudioStatus) => {
    setSaving(true)
    try {
      await api.studio.setStatus('modules', module.id, status)
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="eyebrow">{t('Module')}</span>
        <span className="text-xs text-muted">{module.code}</span>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label={t('Title')}>
          <input className="input" value={form.title} onChange={(event) => update('title', event.target.value)} />
        </Field>
        <Field label={t('Title (Chinese)')}>
          <input className="input" value={form.titleZh} onChange={(event) => update('titleZh', event.target.value)} />
        </Field>
        <Field label={t('Summary')}>
          <textarea className="input min-h-20" value={form.summary}
            onChange={(event) => update('summary', event.target.value)} />
        </Field>
        <Field label={t('Summary (Chinese)')}>
          <textarea className="input min-h-20" value={form.summaryZh}
            onChange={(event) => update('summaryZh', event.target.value)} />
        </Field>
        <Field label={t('Description')}>
          <textarea className="input min-h-24" value={form.description}
            onChange={(event) => update('description', event.target.value)} />
        </Field>
        <Field label={t('Description (Chinese)')}>
          <textarea className="input min-h-24" value={form.descriptionZh}
            onChange={(event) => update('descriptionZh', event.target.value)} />
        </Field>
        <Field label={t('Level')}>
          <input className="input" value={form.level} onChange={(event) => update('level', event.target.value)} />
        </Field>
        <Field label={t('Minutes')}>
          <input className="input" type="number" value={form.estimatedMinutes}
            onChange={(event) => update('estimatedMinutes', event.target.value)} />
        </Field>
        <Field label={t('Sort order')}>
          <input className="input" type="number" value={form.sortOrder}
            onChange={(event) => update('sortOrder', event.target.value)} />
        </Field>
      </div>
      <EditorActions status={module.status} saving={saving} onSave={() => void save()} onStatus={(value) => void setStatus(value)} />
    </div>
  )
}

function LessonEditor({ lesson, onSaved, onError }: {
  lesson: StudioLesson
  onSaved: () => void
  onError: (err: unknown) => void
}) {
  const { t } = useI18n()
  const { form, update } = useEditorState(lesson, (value) => ({
    title: value.title,
    titleZh: value.titleZh ?? '',
    subtitle: value.subtitle ?? '',
    subtitleZh: value.subtitleZh ?? '',
    contentMd: value.contentMd,
    contentMdZh: value.contentMdZh ?? '',
    level: value.level,
    estimatedMinutes: String(value.estimatedMinutes),
    sortOrder: String(value.sortOrder),
    keyTakeaways: (value.keyTakeaways ?? []).join('\n'),
    keyTakeawaysZh: (value.keyTakeawaysZh ?? []).join('\n'),
  }))
  const [saving, setSaving] = useState(false)
  const [questions, setQuestions] = useState<StudioQuestion[]>([])
  const [questionDraft, setQuestionDraft] = useState<StudioQuestion | null>(null)
  const [questionOpen, setQuestionOpen] = useState(false)

  const loadQuestions = useCallback(async () => {
    try {
      setQuestions(await api.studio.practiceQuestions(lesson.id))
    } catch (err) {
      onError(err)
    }
  }, [lesson.id, onError])

  useEffect(() => {
    void loadQuestions()
  }, [loadQuestions])

  const save = async () => {
    setSaving(true)
    try {
      await api.studio.updateLesson(lesson.id, {
        title: form.title,
        titleZh: form.titleZh,
        subtitle: form.subtitle,
        subtitleZh: form.subtitleZh,
        contentMd: form.contentMd,
        contentMdZh: form.contentMdZh,
        level: form.level,
        estimatedMinutes: Number(form.estimatedMinutes) || lesson.estimatedMinutes,
        sortOrder: Number(form.sortOrder) || lesson.sortOrder,
        keyTakeaways: form.keyTakeaways.split('\n').map((line) => line.trim()).filter(Boolean),
        keyTakeawaysZh: form.keyTakeawaysZh.split('\n').map((line) => line.trim()).filter(Boolean),
      })
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: StudioStatus) => {
    setSaving(true)
    try {
      await api.studio.setStatus('lessons', lesson.id, status)
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="eyebrow">{t('Lesson')}</span>
        <span className="text-xs text-muted">{lesson.id.slice(0, 8)}</span>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label={t('Title')}>
          <input className="input" value={form.title} onChange={(event) => update('title', event.target.value)} />
        </Field>
        <Field label={t('Title (Chinese)')}>
          <input className="input" value={form.titleZh} onChange={(event) => update('titleZh', event.target.value)} />
        </Field>
        <Field label={t('Subtitle')}>
          <input className="input" value={form.subtitle} onChange={(event) => update('subtitle', event.target.value)} />
        </Field>
        <Field label={t('Subtitle (Chinese)')}>
          <input className="input" value={form.subtitleZh} onChange={(event) => update('subtitleZh', event.target.value)} />
        </Field>
        <Field label={t('Level')}>
          <input className="input" value={form.level} onChange={(event) => update('level', event.target.value)} />
        </Field>
        <Field label={t('Minutes')}>
          <input className="input" type="number" value={form.estimatedMinutes}
            onChange={(event) => update('estimatedMinutes', event.target.value)} />
        </Field>
        <Field label={t('Sort order')}>
          <input className="input" type="number" value={form.sortOrder}
            onChange={(event) => update('sortOrder', event.target.value)} />
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label={t('Content (Markdown)')}>
          <textarea className="input min-h-48 font-mono text-[0.78rem]" value={form.contentMd}
            onChange={(event) => update('contentMd', event.target.value)} />
        </Field>
        <Field label={t('Content (Chinese)')}>
          <textarea className="input min-h-48 font-mono text-[0.78rem]" value={form.contentMdZh}
            onChange={(event) => update('contentMdZh', event.target.value)} />
        </Field>
        <Field label={t('Takeaways (one per line)')}>
          <textarea className="input min-h-20" value={form.keyTakeaways}
            onChange={(event) => update('keyTakeaways', event.target.value)} />
        </Field>
        <Field label={t('Takeaways (Chinese, one per line)')}>
          <textarea className="input min-h-20" value={form.keyTakeawaysZh}
            onChange={(event) => update('keyTakeawaysZh', event.target.value)} />
        </Field>
      </div>
      <EditorActions status={lesson.status} saving={saving} onSave={() => void save()} onStatus={(value) => void setStatus(value)} />

      <div className="mt-6 border-t border-line pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t('Practice questions')}</h3>
          <button
            type="button"
            className="btn btn-ghost px-2 py-1 text-xs"
            onClick={() => {
              setQuestionDraft(null)
              setQuestionOpen(true)
            }}
          >
            <Plus className="size-3.5" />
            {t('Add question')}
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {questions.length === 0 && <p className="text-sm text-muted">{t('No questions yet.')}</p>}
          {questions.map((question) => (
            <div key={question.id} className="flex items-start gap-3 rounded-xl border border-line px-3 py-2">
              <span className="mt-0.5 text-xs font-semibold text-muted">{question.sortOrder}</span>
              <p className="min-w-0 flex-1 text-sm">{question.prompt}</p>
              <button
                type="button"
                className="text-xs font-semibold text-brand"
                onClick={() => {
                  setQuestionDraft(question)
                  setQuestionOpen(true)
                }}
              >
                {t('Edit')}
              </button>
            </div>
          ))}
        </div>
      </div>

      <QuestionDialog
        open={questionOpen}
        initial={questionDraft}
        onClose={() => setQuestionOpen(false)}
        onSave={async (input) => {
          try {
            if (questionDraft) {
              await api.studio.updateQuestion(questionDraft.id, input)
            } else {
              await api.studio.createPracticeQuestion(lesson.id, input)
            }
            setQuestionOpen(false)
            await loadQuestions()
            onSaved()
          } catch (err) {
            onError(err)
          }
        }}
      />
    </div>
  )
}

function CertificationEditor({ certification, onSaved, onError }: {
  certification: StudioCertification
  onSaved: () => void
  onError: (err: unknown) => void
}) {
  const { t } = useI18n()
  const { form, update } = useEditorState(certification, (value) => ({
    title: value.title,
    titleZh: value.titleZh ?? '',
    description: value.description ?? '',
    descriptionZh: value.descriptionZh ?? '',
    passScore: String(value.passScore),
    questionCount: String(value.questionCount),
    durationMinutes: String(value.durationMinutes),
    validMonths: String(value.validMonths),
    level: value.level ?? '',
    sortOrder: String(value.sortOrder),
  }))
  const [questions, setQuestions] = useState<StudioQuestion[]>([])
  const [questionDraft, setQuestionDraft] = useState<StudioQuestion | null>(null)
  const [questionOpen, setQuestionOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadQuestions = useCallback(async () => {
    try {
      setQuestions(await api.studio.examQuestions(certification.id))
    } catch (err) {
      onError(err)
    }
  }, [certification.id, onError])

  useEffect(() => {
    void loadQuestions()
  }, [loadQuestions])

  const save = async () => {
    setSaving(true)
    try {
      await api.studio.updateCertification(certification.id, {
        title: form.title,
        titleZh: form.titleZh,
        description: form.description,
        descriptionZh: form.descriptionZh,
        passScore: Number(form.passScore) || certification.passScore,
        questionCount: Number(form.questionCount) || certification.questionCount,
        durationMinutes: Number(form.durationMinutes) || certification.durationMinutes,
        validMonths: Number(form.validMonths) || certification.validMonths,
        level: form.level,
        sortOrder: Number(form.sortOrder) || certification.sortOrder,
      })
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: StudioStatus) => {
    setSaving(true)
    try {
      await api.studio.setStatus('certifications', certification.id, status)
      onSaved()
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow">{t('Certification')}</span>
        <span className="text-xs text-muted">{certification.code} · v{certification.version}</span>
        <span className="chip">{t('Question bank')}: {certification.questionBankSize}</span>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field label={t('Title')}>
          <input className="input" value={form.title} onChange={(event) => update('title', event.target.value)} />
        </Field>
        <Field label={t('Title (Chinese)')}>
          <input className="input" value={form.titleZh} onChange={(event) => update('titleZh', event.target.value)} />
        </Field>
        <Field label={t('Description')}>
          <textarea className="input min-h-20" value={form.description}
            onChange={(event) => update('description', event.target.value)} />
        </Field>
        <Field label={t('Description (Chinese)')}>
          <textarea className="input min-h-20" value={form.descriptionZh}
            onChange={(event) => update('descriptionZh', event.target.value)} />
        </Field>
        <Field label={t('Pass score')}>
          <input className="input" type="number" value={form.passScore}
            onChange={(event) => update('passScore', event.target.value)} />
        </Field>
        <Field label={t('Questions per attempt')}>
          <input className="input" type="number" value={form.questionCount}
            onChange={(event) => update('questionCount', event.target.value)} />
        </Field>
        <Field label={t('Duration (minutes)')}>
          <input className="input" type="number" value={form.durationMinutes}
            onChange={(event) => update('durationMinutes', event.target.value)} />
        </Field>
        <Field label={t('Validity (months)')}>
          <input className="input" type="number" value={form.validMonths}
            onChange={(event) => update('validMonths', event.target.value)} />
        </Field>
        <Field label={t('Level')}>
          <input className="input" value={form.level} onChange={(event) => update('level', event.target.value)} />
        </Field>
        <Field label={t('Sort order')}>
          <input className="input" type="number" value={form.sortOrder}
            onChange={(event) => update('sortOrder', event.target.value)} />
        </Field>
      </div>
      <EditorActions status={certification.lifecycleStatus} saving={saving}
        onSave={() => void save()} onStatus={(value) => void setStatus(value)} />

      <div className="mt-6 border-t border-line pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t('Question bank')}</h3>
          <button
            type="button"
            className="btn btn-ghost px-2 py-1 text-xs"
            onClick={() => {
              setQuestionDraft(null)
              setQuestionOpen(true)
            }}
          >
            <Plus className="size-3.5" />
            {t('Add question')}
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {questions.length === 0 && <p className="text-sm text-muted">{t('No questions yet.')}</p>}
          {questions.map((question) => (
            <div key={question.id} className="flex items-start gap-3 rounded-xl border border-line px-3 py-2">
              <span className="mt-0.5 text-xs font-semibold text-muted">{question.sortOrder}</span>
              <p className="min-w-0 flex-1 text-sm">{question.prompt}</p>
              <button
                type="button"
                className="text-xs font-semibold text-brand"
                onClick={() => {
                  setQuestionDraft(question)
                  setQuestionOpen(true)
                }}
              >
                {t('Edit')}
              </button>
            </div>
          ))}
        </div>
      </div>

      <QuestionDialog
        open={questionOpen}
        initial={questionDraft}
        onClose={() => setQuestionOpen(false)}
        onSave={async (input) => {
          try {
            if (questionDraft) {
              await api.studio.updateQuestion(questionDraft.id, input)
            } else {
              await api.studio.createExamQuestion(certification.id, input)
            }
            setQuestionOpen(false)
            await loadQuestions()
            onSaved()
          } catch (err) {
            onError(err)
          }
        }}
      />
    </div>
  )
}

const emptyOptions: AnswerOption[] = [
  { id: 'A', text: '' },
  { id: 'B', text: '' },
  { id: 'C', text: '' },
  { id: 'D', text: '' },
]

function QuestionDialog({ open, initial, onClose, onSave }: {
  open: boolean
  initial: StudioQuestion | null
  onClose: () => void
  onSave: (input: StudioQuestionInput) => Promise<void>
}) {
  const { t } = useI18n()
  const [prompt, setPrompt] = useState('')
  const [promptZh, setPromptZh] = useState('')
  const [explanation, setExplanation] = useState('')
  const [options, setOptions] = useState<AnswerOption[]>(emptyOptions)
  const [optionsZh, setOptionsZh] = useState<AnswerOption[]>(emptyOptions)
  const [correct, setCorrect] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    setPrompt(initial?.prompt ?? '')
    setPromptZh(initial?.promptZh ?? '')
    setExplanation(initial?.explanation ?? '')
    setOptions(initial?.options ?? emptyOptions)
    setOptionsZh(initial?.optionsZh ?? emptyOptions)
    setCorrect(initial?.correctOptions ?? [])
  }, [open, initial])

  const save = async () => {
    const cleaned = options.filter((option) => option.text.trim().length > 0)
    const cleanedZh = optionsZh.filter((option) => option.text.trim().length > 0)
    await onSave({
      prompt,
      promptZh,
      explanation,
      options: cleaned,
      optionsZh: cleanedZh,
      correctOptions: correct.filter((id) => cleaned.some((option) => option.id === id)),
      difficulty: initial?.difficulty ?? 'INTERMEDIATE',
      sortOrder: initial?.sortOrder,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t('Edit question') : t('Add question')}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="btn btn-brand" onClick={() => void save()}>{t('Save')}</button>
        </>
      }
    >
      <div className="space-y-3 text-ink">
        <Field label={t('Prompt')}>
          <textarea className="input min-h-16" value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        </Field>
        <Field label={t('Prompt (Chinese)')}>
          <textarea className="input min-h-16" value={promptZh} onChange={(event) => setPromptZh(event.target.value)} />
        </Field>
        <div>
          <span className="label">{t('Options')}</span>
          <div className="mt-2 space-y-2">
            {options.map((option, index) => (
              <div key={option.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label={`${t('Correct')} ${option.id}`}
                  checked={correct.includes(option.id)}
                  onChange={(event) =>
                    setCorrect((current) =>
                      event.target.checked
                        ? [...current, option.id]
                        : current.filter((id) => id !== option.id),
                    )
                  }
                />
                <span className="w-4 text-xs font-bold text-muted">{option.id}</span>
                <input
                  className="input"
                  value={option.text}
                  placeholder={t('Option')}
                  onChange={(event) =>
                    setOptions((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, text: event.target.value } : item,
                      ),
                    )
                  }
                />
                <input
                  className="input"
                  value={optionsZh[index]?.text ?? ''}
                  placeholder={t('Chinese')}
                  onChange={(event) =>
                    setOptionsZh((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, text: event.target.value } : item,
                      ),
                    )
                  }
                />
              </div>
            ))}
          </div>
        </div>
        <Field label={t('Explanation')}>
          <textarea className="input min-h-16" value={explanation}
            onChange={(event) => setExplanation(event.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

function CreateDialog({ kind, content, selection, onClose, onCreated, onError }: {
  kind: CreateKind
  content: StudioContent | null
  selection: Selection | null
  onClose: () => void
  onCreated: (created: { type: Exclude<CreateKind, null>; id: string }) => Promise<void>
  onError: (err: unknown) => void
}) {
  const { t } = useI18n()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [version, setVersion] = useState('1.0')
  const [moduleId, setModuleId] = useState('')
  const [questionCount, setQuestionCount] = useState('10')
  const [passScore, setPassScore] = useState('80')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!kind) return
    setCode('')
    setName('')
    setVersion('1.0')
    setQuestionCount('10')
    setPassScore('80')
    const track = content?.tracks.find((item) => selection?.type === 'track' && item.id === selection.id)
    const module = findModule(content, selection)
    setModuleId(module?.id ?? track?.modules[0]?.id ?? content?.tracks[0]?.modules[0]?.id ?? '')
  }, [kind, content, selection])

  if (!kind) return null

  const submit = async () => {
    setSaving(true)
    try {
      if (kind === 'track') {
        const created = await api.studio.createTrack({ code, name })
        await onCreated({ type: 'track', id: created.id })
      } else if (kind === 'module') {
        const trackId = selection?.type === 'track'
          ? selection.id
          : content?.tracks.find((track) =>
              track.modules.some((module) =>
                module.id === selection?.id || module.lessons.some((lesson) => lesson.id === selection?.id),
              ),
            )?.id ?? content?.tracks[0]?.id
        if (!trackId) throw new Error('Select a learning path first.')
        const created = await api.studio.createModule(trackId, { code, title: name })
        await onCreated({ type: 'module', id: created.id })
      } else if (kind === 'lesson') {
        const module = findModule(content, selection)
        if (!module) throw new Error('Select a module first.')
        const created = await api.studio.createLesson(module.id, { title: name, contentMd: '' })
        await onCreated({ type: 'lesson', id: created.id })
      } else {
        const created = await api.studio.createCertification({
          code,
          version,
          title: name,
          moduleId,
          questionCount: Number(questionCount) || 10,
          passScore: Number(passScore) || 80,
        })
        await onCreated({ type: 'certification', id: created.id })
      }
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  const title =
    kind === 'track' ? t('New track')
      : kind === 'module' ? t('New module')
        : kind === 'lesson' ? t('New lesson')
          : t('New certification')

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="btn btn-brand" onClick={() => void submit()} disabled={saving}>
            {saving ? t('Saving…') : t('Save')}
          </button>
        </>
      }
    >
      <div className="space-y-3 text-ink">
        <Field label={t('Title')}>
          <input className="input" value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        {(kind === 'track' || kind === 'module' || kind === 'certification') && (
          <Field label={t('Code')}>
            <input className="input" value={code} onChange={(event) => setCode(event.target.value)} />
          </Field>
        )}
        {kind === 'certification' && (
          <>
            <Field label={t('Version')}>
              <input className="input" value={version} onChange={(event) => setVersion(event.target.value)} />
            </Field>
            <Field label={t('Module')}>
              <select className="input" value={moduleId} onChange={(event) => setModuleId(event.target.value)}>
                {content?.tracks.flatMap((track) =>
                  track.modules.map((module) => (
                    <option key={module.id} value={module.id}>{module.title}</option>
                  )),
                )}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Questions per attempt')}>
                <input className="input" type="number" value={questionCount}
                  onChange={(event) => setQuestionCount(event.target.value)} />
              </Field>
              <Field label={t('Pass score')}>
                <input className="input" type="number" value={passScore}
                  onChange={(event) => setPassScore(event.target.value)} />
              </Field>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
