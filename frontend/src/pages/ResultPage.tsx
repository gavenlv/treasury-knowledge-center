import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  Check,
  CheckCircle2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react'
import { api } from '../lib/api'
import { cn, formatDateTime } from '../lib/ui'
import { BadgeCard } from '../components/BadgeCard'
import { useI18n } from '../i18n'

export function ResultPage() {
  const { t, pick } = useI18n()
  const { attemptId = '' } = useParams()
  const result = useQuery({
    queryKey: ['attempt-result', attemptId],
    queryFn: () => api.attempts.result(attemptId),
  })

  if (result.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="skeleton h-56 rounded-[1.6rem]" />
        <div className="mt-5 space-y-3">
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
        </div>
      </div>
    )
  }

  if (result.isError || !result.data) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="card p-8 text-center">
          <AlertTriangle className="mx-auto size-6 text-gold" />
          <h1 className="mt-3 text-lg font-semibold">{t('Result unavailable')}</h1>
          <p className="mt-1 text-sm text-muted">
            {result.error instanceof Error ? result.error.message : t('This attempt could not be found.')}
          </p>
          <Link to="/certifications" className="btn btn-primary mt-5">
            {t('Back to certifications')}
          </Link>
        </div>
      </div>
    )
  }

  const data = result.data
  const passed = data.passed
  const accuracy = data.questionCount ? Math.round((data.correctCount / data.questionCount) * 100) : 0

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-paper/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-[#00b598] text-[0.65rem] font-extrabold text-white">
              TK
            </div>
            <div>
              <div className="text-[0.82rem] font-semibold leading-tight">{t('Treasury')}</div>
              <div className="text-[0.58rem] uppercase tracking-[0.2em] text-muted">{t('Knowledge Center')}</div>
            </div>
          </Link>
          <Link to="/certifications" className="btn btn-ghost btn-sm">
            {t('Certifications')}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-7 sm:px-6">
        <section
          className={cn(
            'animate-rise relative overflow-hidden rounded-[1.6rem] border p-6 sm:p-8',
            passed ? 'border-mint/30 feature-panel' : 'border-line bg-surface',
          )}
        >
          {passed && (
            <>
              <div className="absolute -right-20 -top-24 size-72 rounded-full bg-mint/25 blur-3xl" />
              <div className="absolute -bottom-24 -left-16 size-64 rounded-full bg-brand/25 blur-3xl" />
            </>
          )}
          <div className="relative grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <div
                className={cn(
                  'inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em]',
                  passed ? 'panel-chip panel-ink' : 'bg-rose-soft text-rose',
                )}
              >
                {passed ? <BadgeCheck className="size-3.5" /> : <XCircle className="size-3.5" />}
                {passed ? t('Certification passed') : t('Not passed yet')}
              </div>
              <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-[2rem]">
                {pick(data.certificationTitle, data.certificationTitleZh)}
              </h1>
              <p className={cn('mt-2 text-[0.8rem]', passed ? 'panel-muted' : 'text-muted')}>
                {t('Version {version} · submitted {date}', {
                  version: data.certificationVersion,
                  date: formatDateTime(data.submittedAt),
                })}
              </p>

              <div className="mt-5 grid max-w-md grid-cols-3 gap-3">
                {[
                  { label: 'Correct', value: `${data.correctCount}/${data.questionCount}` },
                  { label: 'Accuracy', value: `${accuracy}%` },
                  { label: 'Pass mark', value: `${data.passScore}%` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={cn(
                      'rounded-xl px-3 py-2.5',
                      passed ? 'panel-chip' : 'bg-paper',
                    )}
                  >
                    <div
                      className={cn(
                        'text-[0.6rem] font-semibold uppercase tracking-[0.12em]',
                        passed ? 'panel-faint' : 'text-muted',
                      )}
                    >
                      {t(item.label)}
                    </div>
                    <div className="mt-1 text-lg font-semibold">{item.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center justify-center">
              <div
                className={cn(
                  'grid size-28 place-items-center rounded-full border-[6px] sm:size-32',
                  passed ? 'border-mint/60' : 'border-line',
                )}
              >
                <div className="text-center">
                  <div className="text-3xl font-semibold tracking-tight">{data.score}%</div>
                  <div
                    className={cn(
                      'text-[0.6rem] uppercase tracking-[0.16em]',
                      passed ? 'panel-faint' : 'text-muted',
                    )}
                  >
                    {t('score')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {passed && data.badge ? (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">
              <Award className="size-4 text-gold" /> {t('Badge issued')}
            </div>
            <BadgeCard badge={data.badge} />
          </section>
        ) : (
          !passed && (
            <section className="rounded-2xl border border-gold/25 bg-gold-soft px-5 py-4">
              <div className="flex gap-2.5 text-[0.82rem] leading-relaxed text-gold">
                <RotateCcw className="mt-0.5 size-4 shrink-0" />
                <p>
                  {t('You scored {score}% against a {pass}% pass mark. Review the explanations below, revisit the module, and retake when you are ready — there is no penalty for another attempt.', {
                    score: data.score,
                    pass: data.passScore,
                  })}
                </p>
              </div>
            </section>
          )
        )}

        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="eyebrow">{t('Answer review')}</div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight">{t('Question breakdown')}</h2>
            </div>
            <span className="text-[0.7rem] text-muted">
              {t('{correct} correct · {incorrect} incorrect', {
                correct: data.correctCount,
                incorrect: data.questionCount - data.correctCount,
              })}
            </span>
          </div>

          <div className="space-y-3">
            {data.results.map((item, index) => {
              const selected = new Set(item.selected)
              const correct = new Set(item.correctOptions)
              return (
                <article
                  key={item.questionId}
                  className={cn(
                    'card p-5',
                    item.correct ? 'border-l-[3px] border-l-mint' : 'border-l-[3px] border-l-rose',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold',
                        item.correct ? 'bg-mint-soft text-mint' : 'bg-rose-soft text-rose',
                      )}
                    >
                      {item.correct ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted">
                        {t('Question {index}', { index: index + 1 })}
                      </div>
                      <h3 className="mt-1 text-[0.92rem] font-semibold leading-relaxed">
                        {pick(item.prompt, item.promptZh)}
                      </h3>

                      <ul className="mt-3 space-y-1.5">
                        {item.options.map((option) => {
                          const isCorrect = correct.has(option.id)
                          const isSelected = selected.has(option.id)
                          return (
                            <li
                              key={option.id}
                              className={cn(
                                'flex items-start gap-2.5 rounded-lg border px-3 py-2 text-[0.8rem] leading-relaxed',
                                isCorrect && 'border-mint/30 bg-mint-soft/60',
                                !isCorrect && isSelected && 'border-rose/30 bg-rose-soft/60',
                                !isCorrect && !isSelected && 'border-line/70 bg-paper/40',
                              )}
                            >
                              <span
                                className={cn(
                                  'mt-0.5 grid size-5 shrink-0 place-items-center rounded text-[0.6rem] font-bold',
                                  isCorrect && 'bg-mint text-white',
                                  !isCorrect && isSelected && 'bg-rose text-white',
                                  !isCorrect && !isSelected && 'bg-surface text-muted',
                                )}
                              >
                                {option.id}
                              </span>
                              <span className="flex-1">{pick(option.text, option.textZh)}</span>
                              <span className="mt-0.5 shrink-0 text-[0.6rem] font-semibold uppercase tracking-[0.08em]">
                                {isCorrect && <span className="text-mint">{t('Correct')}</span>}
                                {!isCorrect && isSelected && <span className="text-rose">{t('Your pick')}</span>}
                              </span>
                            </li>
                          )
                        })}
                      </ul>

                      {item.explanation && (
                        <div className="mt-3 flex gap-2 rounded-xl bg-paper px-3.5 py-3 text-[0.78rem] leading-relaxed text-muted">
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-brand" />
                          {pick(item.explanation, item.explanationZh)}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <Link to="/" className="btn btn-ghost">
            {t('Back to dashboard')}
          </Link>
          <div className="flex flex-wrap gap-2">
            <Link to="/badges" className="btn btn-soft">
              <Award className="size-4" /> {t('My badges')}
            </Link>
            <Link to="/certifications" className="btn btn-primary">
              {passed ? t('Explore more certifications') : t('Try another certification')}
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
