import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flag,
  Grid3X3,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
} from 'lucide-react'
import { api } from '../lib/api'
import { cn, formatTimer, levelLabel } from '../lib/ui'
import { Modal } from '../components/Modal'
import { StudyMaterialCard } from '../components/StudyMaterialCard'
import { InlineError } from '../components/Ui'
import { useI18n } from '../i18n'

interface Draft {
  answers: Record<string, string[]>
  index: number
}

function draftKey(attemptId: string) {
  return `tkc.draft.${attemptId}`
}

function readDraft(attemptId: string): Draft {
  try {
    const raw = window.localStorage.getItem(draftKey(attemptId))
    if (!raw) return { answers: {}, index: 0 }
    const parsed = JSON.parse(raw) as Partial<Draft>
    return {
      answers: parsed.answers ?? {},
      index: typeof parsed.index === 'number' ? parsed.index : 0,
    }
  } catch {
    return { answers: {}, index: 0 }
  }
}

export function ExamPage() {
  const { attemptId = '' } = useParams()
  const { t, pick, lang, toggleLang } = useI18n()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const runner = useQuery({ queryKey: ['attempt', attemptId], queryFn: () => api.attempts.get(attemptId) })
  const [draft] = useState(() => readDraft(attemptId))
  const [answers, setAnswers] = useState<Record<string, string[]>>(draft.answers)
  const [index, setIndex] = useState(draft.index)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.localStorage.getItem('tkc.exam.panel') !== 'closed'
  })
  const submittedRef = useRef(false)

  useEffect(() => {
    window.localStorage.setItem('tkc.exam.panel', panelOpen ? 'open' : 'closed')
  }, [panelOpen])

  const submit = useMutation({
    mutationFn: (payload: { questionId: string; selected: string[] }[]) =>
      api.attempts.submit(attemptId, payload),
    onSuccess: () => {
      window.localStorage.removeItem(draftKey(attemptId))
      void queryClient.invalidateQueries({ queryKey: ['overview'] })
      void queryClient.invalidateQueries({ queryKey: ['certifications'] })
      void queryClient.invalidateQueries({ queryKey: ['badges'] })
      navigate(`/attempts/${attemptId}/result`, { replace: true })
    },
  })

  const questions = runner.data?.questions ?? []
  const total = questions.length
  const current = questions[Math.min(index, Math.max(0, total - 1))]
  const answeredCount = questions.filter((question) => (answers[question.id]?.length ?? 0) > 0).length
  const unanswered = total - answeredCount

  useEffect(() => {
    if (!runner.data) return
    const tick = () => {
      const seconds = Math.floor((new Date(runner.data.expiresAt).getTime() - Date.now()) / 1000)
      setRemaining(Math.max(0, seconds))
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [runner.data])

  useEffect(() => {
    if (!runner.data) return
    window.localStorage.setItem(draftKey(attemptId), JSON.stringify({ answers, index }))
  }, [answers, index, attemptId, runner.data])

  const buildAnswers = () =>
    questions.map((question) => ({ questionId: question.id, selected: answers[question.id] ?? [] }))

  useEffect(() => {
    if (remaining !== 0 || !runner.data || submittedRef.current) return
    submittedRef.current = true
    submit.mutate(buildAnswers())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, runner.data])

  const toggle = (questionId: string, optionId: string) => {
    setAnswers((currentAnswers) => {
      const existing = currentAnswers[questionId] ?? []
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId]
      return { ...currentAnswers, [questionId]: next }
    })
  }

  const timerTone = useMemo(() => {
    if (remaining == null) return 'text-ink'
    if (remaining <= 120) return 'text-rose'
    if (remaining <= 300) return 'text-gold'
    return 'text-ink'
  }, [remaining])

  if (runner.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="text-sm font-semibold text-muted">{t('Preparing your exam…')}</div>
      </div>
    )
  }

  if (runner.isError || !runner.data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="card w-full max-w-md p-7 text-center">
          <AlertTriangle className="mx-auto size-6 text-gold" />
          <h1 className="mt-3 text-lg font-semibold">{t('This attempt is not available')}</h1>
          <p className="mt-1 text-sm text-muted">
            {runner.error instanceof Error ? runner.error.message : t('The attempt may have expired or been closed.')}
          </p>
          <Link to="/certifications" className="btn btn-primary mt-5">
            {t('Back to certifications')}
          </Link>
        </div>
      </div>
    )
  }

  const data = runner.data

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-[#00b598] text-[0.65rem] font-extrabold text-white">
              TK
            </div>
            <div className="min-w-0">
              <div className="truncate text-[0.82rem] font-semibold">{pick(data.certificationTitle, data.certificationTitleZh)}</div>
              <div className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                {t('Certification exam · v{version}', { version: data.certificationVersion })}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" className="btn btn-ghost btn-sm" onClick={toggleLang}>
              {lang === 'en' ? '中文' : 'EN'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPanelOpen((open) => !open)}
              aria-expanded={panelOpen}
              title={panelOpen ? t('Hide study panel') : t('Show study panel')}
            >
              {panelOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
              <span className="hidden sm:inline">{t('Study panel')}</span>
            </button>
            <div className={cn('flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-bold tabular-nums', timerTone)}>
              <Clock className="size-3.5" />
              {remaining == null ? '--:--' : formatTimer(remaining)}
            </div>
            <Link to="/certifications" className="btn btn-ghost btn-sm">
              {t('Save & exit')}
            </Link>
          </div>
        </div>
        <div className="h-1 w-full bg-line">
          <div
            className="h-full bg-brand transition-all duration-500"
            style={{ width: `${total ? (answeredCount / total) * 100 : 0}%` }}
          />
        </div>
      </header>

      <main
        className={cn(
          'mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6',
          panelOpen && 'lg:grid-cols-[minmax(0,1fr)_290px]',
        )}
      >
        <section className="min-w-0">
          {current && (
            <div className="card p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="pill-strong">
                    {t('Question {index} of {count}', { index: index + 1, count: total })}
                  </span>
                  <span className="chip">{t(levelLabel(current.difficulty) ?? current.difficulty)}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[0.68rem] font-medium text-muted">
                  <Check className="size-3.5" /> {t('Select all that apply')}
                </span>
              </div>

              <h1 className="mt-5 text-[1.15rem] font-semibold leading-relaxed sm:text-[1.3rem]">
                {pick(current.prompt, current.promptZh)}
              </h1>

              <div className="mt-6 space-y-2.5">
                {current.options.map((option) => {
                  const isSelected = (answers[current.id] ?? []).includes(option.id)
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={cn('option-row py-4', isSelected && 'selected')}
                      onClick={() => toggle(current.id, option.id)}
                    >
                      <span className="option-key">{option.id}</span>
                      <span className="pt-0.5 text-[0.9rem] leading-relaxed">{pick(option.text, option.textZh)}</span>
                      <span
                        className={cn(
                          'ml-auto mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border',
                          isSelected ? 'border-brand bg-brand text-white' : 'border-line bg-surface',
                        )}
                      >
                        {isSelected && <Check className="size-3" strokeWidth={3} />}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={index === 0}
                  onClick={() => setIndex((value) => Math.max(0, value - 1))}
                >
                  <ArrowLeft className="size-4" /> {t('Previous')}
                </button>
                <div className="text-[0.72rem] text-muted">
                  {(answers[current.id]?.length ?? 0) > 0
                    ? answers[current.id].length > 1
                      ? t('{count} options selected', { count: answers[current.id].length })
                      : t('{count} option selected', { count: answers[current.id].length })
                    : t('No option selected yet')}
                </div>
                {index < total - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setIndex((value) => Math.min(total - 1, value + 1))}
                  >
                    {t('Next')} <ArrowRight className="size-4" />
                  </button>
                ) : (
                  <button type="button" className="btn btn-brand" onClick={() => setConfirmOpen(true)}>
                    {t('Review & submit')} <Flag className="size-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {submit.isError && (
            <div className="mt-4">
              <InlineError message={submit.error instanceof Error ? submit.error.message : t('Unable to submit.')} />
            </div>
          )}
        </section>

        {panelOpen && (
          <aside className="space-y-4">
            <StudyMaterialCard source={current?.source} />
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="eyebrow">{t('Question palette')}</div>
              <Grid3X3 className="size-3.5 text-muted" />
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {questions.map((question, questionIndex) => {
                const isAnswered = (answers[question.id]?.length ?? 0) > 0
                const isCurrent = questionIndex === index
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => setIndex(questionIndex)}
                    className={cn(
                      'grid aspect-square place-items-center rounded-lg border text-[0.72rem] font-bold transition',
                      isAnswered
                        ? 'border-brand/40 bg-brand-soft text-brand-deep'
                        : 'border-line bg-surface text-muted hover:border-line-strong',
                      isCurrent && 'ring-2 ring-brand ring-offset-1',
                    )}
                  >
                    {questionIndex + 1}
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-[0.65rem] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-brand" /> {t('Answered {count}', { count: answeredCount })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-line-strong" /> {t('Unanswered {count}', { count: unanswered })}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-brand mt-5 w-full"
              onClick={() => setConfirmOpen(true)}
              disabled={submit.isPending}
            >
              {t('Submit attempt')} <ShieldCheck className="size-4" />
            </button>
            <p className="mt-2 text-center text-[0.65rem] leading-relaxed text-muted">
              {t('Auto-submits when the timer reaches zero.')}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface/70 p-4 text-[0.7rem] leading-relaxed text-muted">
            <div className="eyebrow">{t('Scoring')}</div>
            <p className="mt-2">
              {t('Pass mark is')} <span className="font-semibold text-ink">{data.passScore}%</span>{' '}
              {t('of {count} questions. Multi-select questions are graded all-or-nothing. Your draft is saved on this device.', { count: total })}
            </p>
          </div>
          </aside>
        )}
      </main>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('Submit your attempt?')}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmOpen(false)}>
              {t('Keep working')}
            </button>
            <button
              type="button"
              className="btn btn-brand"
              disabled={submit.isPending}
              onClick={() => {
                submittedRef.current = true
                submit.mutate(buildAnswers())
              }}
            >
              {submit.isPending ? t('Submitting…') : t('Submit now')}
            </button>
          </>
        }
      >
        {unanswered > 0 ? (
          <>
            <div className="flex gap-2 rounded-xl bg-gold-soft px-3.5 py-3 text-[0.8rem] text-gold">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              {unanswered > 1
                ? t('{count} questions are unanswered. Unanswered questions score zero.', { count: unanswered })
                : t('{count} question is unanswered. Unanswered questions score zero.', { count: unanswered })}
            </div>
            <p className="mt-3">{t('You can go back and complete them, or submit now.')}</p>
          </>
        ) : (
          <p>{t('All {count} questions have a selection. Once submitted, the attempt is graded immediately.', { count: total })}</p>
        )}
      </Modal>
    </div>
  )
}
