import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  ExternalLink,
  Languages,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react'
import { api } from '../lib/api'
import type { PracticeCheckResponse } from '../lib/types'
import { accentOf, cn, levelLabel } from '../lib/ui'
import { useI18n } from '../i18n'
import { Markdown } from '../components/Markdown'
import { ProgressRing } from '../components/ProgressRing'
import { InlineError } from '../components/Ui'

export function LessonPage() {
  const { lessonId = '' } = useParams()
  const { lang, t, pick } = useI18n()
  const queryClient = useQueryClient()
  const lesson = useQuery({ queryKey: ['lesson', lessonId], queryFn: () => api.lessons.get(lessonId) })
  const moduleQuery = useQuery({
    queryKey: ['module', lesson.data?.moduleId],
    queryFn: () => api.modules.get(lesson.data!.moduleId),
    enabled: Boolean(lesson.data?.moduleId),
  })

  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [feedback, setFeedback] = useState<PracticeCheckResponse | null>(null)
  const [completedLocally, setCompletedLocally] = useState(false)
  const [showBilingual, setShowBilingual] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem('tkc.lesson.bilingual') === 'true'
  })

  const toggleBilingual = () => {
    setShowBilingual((value) => {
      const next = !value
      window.localStorage.setItem('tkc.lesson.bilingual', String(next))
      return next
    })
  }

  const completeMutation = useMutation({
    mutationFn: () => api.lessons.complete(lessonId),
    onSuccess: () => {
      setCompletedLocally(true)
      void queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] })
      void queryClient.invalidateQueries({ queryKey: ['module'] })
      void queryClient.invalidateQueries({ queryKey: ['overview'] })
      void queryClient.invalidateQueries({ queryKey: ['tracks'] })
      void queryClient.invalidateQueries({ queryKey: ['track'] })
      void queryClient.invalidateQueries({ queryKey: ['certifications'] })
    },
  })

  const checkMutation = useMutation({
    mutationFn: (answers: { questionId: string; selected: string[] }[]) =>
      api.lessons.checkPractice(lessonId, answers),
    onSuccess: (response) => {
      setFeedback(response)
      void queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] })
      void queryClient.invalidateQueries({ queryKey: ['overview'] })
    },
  })

  const feedbackByQuestion = useMemo(() => {
    const map = new Map<string, PracticeCheckResponse['results'][number]>()
    feedback?.results.forEach((result) => map.set(result.questionId, result))
    return map
  }, [feedback])

  if (lesson.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton h-10 w-2/3" />
        <div className="skeleton h-96" />
      </div>
    )
  }

  if (lesson.isError || !lesson.data) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center">
        <h2 className="text-lg font-semibold">{t('Lesson not available')}</h2>
        <p className="mt-1 text-sm text-muted">{t('It may have been moved or retired.')}</p>
        <Link to="/learn" className="btn btn-primary mt-5">
          {t('Back to learning')}
        </Link>
      </div>
    )
  }

  const data = lesson.data
  const accent = accentOf(data.trackAccent)
  const isCompleted = completedLocally || data.status === 'COMPLETED'
  const checked = feedback !== null
  const allAnswered =
    data.practiceQuestions.length > 0 &&
    data.practiceQuestions.every((question) => (selected[question.id]?.length ?? 0) > 0)
  const module = moduleQuery.data
  const bilingual = Boolean(data.contentMdZh) && (lang === 'zh' || showBilingual)

  const toggleOption = (questionId: string, optionId: string) => {
    setFeedback(null)
    setSelected((current) => {
      const existing = current[questionId] ?? []
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId]
      return { ...current, [questionId]: next }
    })
  }

  const checkAnswers = () => {
    const answers = data.practiceQuestions.map((question) => ({
      questionId: question.id,
      selected: selected[question.id] ?? [],
    }))
    checkMutation.mutate(answers)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link to={`/learn/${data.trackCode}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-ink">
          <ArrowLeft className="size-4" /> {pick(data.trackName, data.trackNameZh)}
        </Link>
        <span className="text-muted/40">/</span>
        <Link to={`/modules/${data.moduleId}`} className="hover:text-ink">
          {pick(data.moduleTitle, data.moduleTitleZh)}
        </Link>
        <span className="text-muted/40">/</span>
        <span className="text-ink">{t('Lesson {index} of {count}', { index: data.lessonIndex, count: data.lessonCount })}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_288px]">
        <article className="min-w-0">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip" style={{ background: accent.soft, color: accent.ink, borderColor: 'transparent' }}>
                {pick(data.moduleTitle, data.moduleTitleZh)}
              </span>
              <span className="chip">
                <Clock className="size-3" /> {t('{count} min', { count: data.estimatedMinutes })}
              </span>
              {levelLabel(data.level) && <span className="chip">{t(levelLabel(data.level)!)}</span>}
              <span className="chip">
                <Target className="size-3" /> {t('{count} knowledge checks', { count: data.practiceQuestions.length })}
              </span>
              {isCompleted && (
                <span className="chip chip-mint">
                  <Check className="size-3" /> {t('Completed')}
                </span>
              )}
              {lang === 'en' && data.contentMdZh && (
                <button
                  type="button"
                  onClick={toggleBilingual}
                  aria-pressed={showBilingual}
                  className={cn('chip cursor-pointer', showBilingual && 'chip-mint')}
                >
                  <Languages className="size-3" />
                  {showBilingual ? t('Hide bilingual') : t('Show bilingual')}
                </button>
              )}
            </div>
            <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-[2.35rem]">
              {pick(data.title, data.titleZh)}
            </h1>
            {bilingual && data.titleZh && (
              <p className="mt-1 text-[0.95rem] font-medium text-muted">
                {lang === 'zh' ? data.title : data.titleZh}
              </p>
            )}
            {pick(data.subtitle, data.subtitleZh) && (
              <p className="mt-2 text-[1.02rem] text-muted">{pick(data.subtitle, data.subtitleZh)}</p>
            )}
          </header>

          {data.video && (
            <a
              href={data.video.url}
              target="_blank"
              rel="noreferrer noopener"
              className="card card-hover group mt-6 flex items-center gap-4 p-4"
            >
              <div
                className="relative grid size-16 shrink-0 place-items-center rounded-2xl"
                style={{ background: accent.gradient }}
              >
                <div className="grid size-9 place-items-center rounded-full bg-white/90 text-night shadow">
                  <Play className="ml-0.5 size-3.5 fill-ink" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted">
                  <Play className="size-3" /> {t('Expert video summary')}
                </div>
                <h2 className="mt-1 truncate text-[0.95rem] font-semibold">
                  {pick(data.video.title, data.video.titleZh)}
                </h2>
                <div className="mt-0.5 text-[0.72rem] text-muted">{data.video.speaker}</div>
                {pick(data.video.summary, data.video.summaryZh) && (
                  <p className="mt-1 line-clamp-1 text-[0.72rem] text-muted/80">
                    {pick(data.video.summary, data.video.summaryZh)}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5 text-[0.7rem] font-semibold" style={{ color: accent.main }}>
                {t('Watch')} <ExternalLink className="size-3.5" />
              </div>
            </a>
          )}

          <div className="mt-7 space-y-9">
            {bilingual && data.contentMdZh && (
              <section>
                <div className="mb-3 inline-flex items-center rounded-full bg-brand-soft px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-brand">
                  {t('Bilingual view')}
                </div>
                <Markdown content={data.contentMdZh} />
              </section>
            )}
            <section className={bilingual ? 'border-t border-line pt-7' : undefined}>
              {bilingual && (
                <div className="mb-3 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">
                  {t('English original')}
                </div>
              )}
              <Markdown content={data.contentMd} />
            </section>
          </div>

          {(data.keyTakeaways.length > 0 || (bilingual && data.keyTakeawaysZh?.length)) && (
            <section
              className="mt-8 rounded-[1.2rem] border p-5"
              style={{ background: accent.soft, borderColor: `color-mix(in srgb, ${accent.main} 18%, transparent)` }}
            >
              <div className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.16em]" style={{ color: accent.ink }}>
                <Sparkles className="size-3.5" /> {t('Key takeaways')}
              </div>
              {bilingual && data.keyTakeawaysZh?.length ? (
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-2 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">{t('English')}</div>
                    <ul className="space-y-2.5">
                      {data.keyTakeaways.map((takeaway) => (
                        <li key={takeaway} className="flex gap-2.5 text-[0.86rem] leading-relaxed text-ink/80">
                          <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: accent.main }} strokeWidth={2.5} />
                          {takeaway}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="mb-2 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted">中文</div>
                    <ul className="space-y-2.5">
                      {data.keyTakeawaysZh.map((takeaway) => (
                        <li key={takeaway} className="flex gap-2.5 text-[0.86rem] leading-relaxed text-ink/80">
                          <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: accent.main }} strokeWidth={2.5} />
                          {takeaway}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {(lang === 'zh' && data.keyTakeawaysZh?.length ? data.keyTakeawaysZh : data.keyTakeaways).map((takeaway) => (
                    <li key={takeaway} className="flex gap-2.5 text-[0.86rem] leading-relaxed text-ink/80">
                      <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: accent.main }} strokeWidth={2.5} />
                      {takeaway}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="mt-9">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="eyebrow">{t('Knowledge check')}</div>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">{t('Prove the concept')}</h2>
                <p className="mt-1 text-[0.8rem] text-muted">
                  {t('Every question is multiple-select. Select all correct options — partial matches score zero.')}
                </p>
              </div>
              {checked && feedback && (
                <div
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-sm font-semibold',
                    feedback.allCorrect ? 'bg-mint-soft text-mint' : 'bg-gold-soft text-gold',
                  )}
                >
                  {t('{score} / {total} correct', { score: feedback.score, total: feedback.total })}
                </div>
              )}
            </div>

            <div className="mt-4 space-y-4">
              {data.practiceQuestions.map((question, questionIndex) => {
                const questionFeedback = feedbackByQuestion.get(question.id)
                const chosen = selected[question.id] ?? []
                return (
                  <div key={question.id} className="card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex gap-3">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-paper-deep text-[0.7rem] font-bold text-muted">
                          {questionIndex + 1}
                        </span>
                        <h3 className="text-[0.93rem] font-semibold leading-relaxed">
                          {pick(question.prompt, question.promptZh)}
                        </h3>
                      </div>
                      <span className="hidden shrink-0 rounded-full bg-paper px-2 py-1 text-[0.58rem] font-bold uppercase tracking-[0.12em] text-muted sm:block">
                        {question.difficulty}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2">
                      {question.options.map((option) => {
                        const isSelected = chosen.includes(option.id)
                        const isCorrect = questionFeedback?.correctOptions.includes(option.id) ?? false
                        const isWrongSelected = Boolean(questionFeedback && isSelected && !isCorrect)
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={cn(
                              'option-row',
                              isSelected && !questionFeedback && 'selected',
                              questionFeedback && isCorrect && 'correct',
                              isWrongSelected && 'incorrect',
                            )}
                            onClick={() => toggleOption(question.id, option.id)}
                          >
                            <span className="option-key">{option.id}</span>
                            <span className="pt-0.5 leading-relaxed">{pick(option.text, option.textZh)}</span>
                            {questionFeedback && isCorrect && (
                              <CheckCircle2 className="ml-auto mt-0.5 size-4 shrink-0 text-mint" />
                            )}
                            {isWrongSelected && <XCircle className="ml-auto mt-0.5 size-4 shrink-0 text-rose" />}
                          </button>
                        )
                      })}
                    </div>

                    {questionFeedback && (
                      <div
                        className={cn(
                          'mt-4 rounded-xl border px-4 py-3 text-[0.8rem] leading-relaxed',
                          questionFeedback.correct
                            ? 'border-mint/20 bg-mint-soft text-[#065f4e]'
                            : 'border-rose/20 bg-rose-soft text-[#8a2c33]',
                        )}
                      >
                        <div className="flex items-center gap-1.5 font-semibold">
                          {questionFeedback.correct ? (
                            <>
                              <CheckCircle2 className="size-3.5" /> {t('Correct')}
                            </>
                          ) : (
                            <>
                              <XCircle className="size-3.5" /> {t('Correct answer: {answer}', { answer: questionFeedback.correctOptions.join(', ') })}
                            </>
                          )}
                        </div>
                        {pick(questionFeedback.explanation, questionFeedback.explanationZh) && (
                          <p className="mt-1 opacity-90">
                            {pick(questionFeedback.explanation, questionFeedback.explanationZh)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!allAnswered || checkMutation.isPending}
                onClick={checkAnswers}
              >
                {checkMutation.isPending ? t('Checking…') : checked ? t('Check again') : t('Check answers')}
                {!checkMutation.isPending && <ChevronRight className="size-4" />}
              </button>
              {checked && !feedback?.allCorrect && (
                <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-muted">
                  <RotateCcw className="size-3.5" /> {t('Adjust your selections and check again.')}
                </span>
              )}
              {!allAnswered && !checked && (
                <span className="text-[0.75rem] text-muted">{t('Answer every question to check.')}</span>
              )}
            </div>

            <InlineError message={checkMutation.error instanceof Error ? checkMutation.error.message : null} />

            {(feedback?.allCorrect || isCompleted) && (
              <div className="mt-5 rounded-[1.2rem] border border-mint/25 bg-mint-soft/60 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#065f4e]">
                      <CheckCircle2 className="size-4" />
                      {isCompleted ? t('Lesson complete') : t('Knowledge check passed')}
                    </div>
                    <p className="mt-1 text-[0.78rem] text-[#0d6b58]/85">
                      {isCompleted
                        ? t('You can always revisit the material. Move on when you are ready.')
                        : t('Mark the lesson complete to update your module progress.')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!isCompleted && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => completeMutation.mutate()}
                        disabled={completeMutation.isPending}
                      >
                        {completeMutation.isPending ? t('Saving…') : t('Complete lesson')}
                        <Check className="size-4" />
                      </button>
                    )}
                    {isCompleted && data.nextLessonId && (
                      <Link to={`/lessons/${data.nextLessonId}`} className="btn btn-brand">
                        {t('Next lesson')} <ArrowRight className="size-4" />
                      </Link>
                    )}
                    {isCompleted && !data.nextLessonId && (
                      <Link to={`/modules/${data.moduleId}`} className="btn btn-brand">
                        {t('Back to module')} <ArrowRight className="size-4" />
                      </Link>
                    )}
                  </div>
                </div>
                {completeMutation.isError && (
                  <div className="mt-3">
                    <InlineError
                      message={
                        completeMutation.error instanceof Error
                          ? completeMutation.error.message
                          : t('Unable to complete the lesson.')
                      }
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          <nav className="mt-9 flex items-center justify-between border-t border-line pt-5">
            {data.previousLessonId ? (
              <Link
                to={`/lessons/${data.previousLessonId}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
              >
                <ArrowLeft className="size-4" /> {t('Previous lesson')}
              </Link>
            ) : (
              <span />
            )}
            {data.nextLessonId ? (
              <Link
                to={`/lessons/${data.nextLessonId}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand"
              >
                {t('Next lesson')} <ArrowRight className="size-4" />
              </Link>
            ) : (
              <Link to={`/modules/${data.moduleId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                {t('Finish module')} <ArrowRight className="size-4" />
              </Link>
            )}
          </nav>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="eyebrow">{t('In this module')}</div>
              <span className="text-[0.68rem] font-semibold text-muted">
                {data.lessonIndex}/{data.lessonCount}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <ProgressRing
                value={module?.progressPercent ?? 0}
                size={56}
                stroke={6}
                color={accent.main}
                trackColor="#eceadf"
              >
                <span className="text-[0.68rem] font-semibold">{module?.progressPercent ?? 0}%</span>
              </ProgressRing>
              <div className="text-[0.72rem] leading-relaxed text-muted">
                <div className="font-semibold text-ink">{pick(data.moduleTitle, data.moduleTitleZh)}</div>
                {module
                  ? t('{done} of {total} lessons complete', {
                      done: module.lessons.filter((item) => item.status === 'COMPLETED').length,
                      total: module.lessons.length,
                    })
                  : t('Module progress')}
              </div>
            </div>

            <div className="mt-4 space-y-1">
              {module?.lessons.map((item, index) => {
                const active = item.id === data.id
                return (
                  <Link
                    key={item.id}
                    to={`/lessons/${item.id}`}
                    className={cn('rail-link', active && 'current')}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {item.status === 'COMPLETED' ? (
                        <CheckCircle2 className="size-3.5 shrink-0 text-mint" />
                      ) : active ? (
                        <Circle className="size-3.5 shrink-0 fill-brand/15 text-brand" />
                      ) : (
                        <Circle className="size-3.5 shrink-0 text-muted/40" />
                      )}
                      <span className="truncate text-[0.75rem]">
                        {index + 1}. {pick(item.title, item.titleZh)}
                      </span>
                    </span>
                  </Link>
                )
              })}
            </div>

            <Link to={`/modules/${data.moduleId}`} className="btn btn-ghost btn-sm mt-4 w-full">
              {t('Module overview')}
            </Link>
          </div>

          <div className="rounded-2xl border border-line bg-surface/70 p-4 text-[0.72rem] leading-relaxed text-muted">
            <div className="eyebrow">{t('How scoring works')}</div>
            <p className="mt-2">
              {t('Each question is multi-select and is graded as all-or-nothing. You need every question correct before the lesson can be completed.')}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
