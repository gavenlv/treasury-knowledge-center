import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { accentOf, certificationState, formatDate, formatDateTime, levelLabel, statusLabel } from '../lib/ui'
import { InlineError, StateChip } from '../components/Ui'
import { useI18n } from '../i18n'

export function CertificationPage() {
  const { t, pick } = useI18n()
  const { certificationId = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const detail = useQuery({
    queryKey: ['certification', certificationId],
    queryFn: () => api.certifications.get(certificationId),
  })
  const start = useMutation({
    mutationFn: () => api.certifications.start(certificationId),
    onSuccess: (response) => navigate(`/attempts/${response.attemptId}`),
  })

  if (detail.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-8 w-56" />
        <div className="skeleton h-64 rounded-[1.6rem]" />
        <div className="skeleton h-64" />
      </div>
    )
  }

  if (detail.isError || !detail.data) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center">
        <h2 className="text-lg font-semibold">{t('Certification not available')}</h2>
        <p className="mt-1 text-sm text-muted">{t('It may have been retired or replaced by a new version.')}</p>
        <Link to="/certifications" className="btn btn-primary mt-5">
          {t('Back to catalogue')}
        </Link>
      </div>
    )
  }

  const { certification: cert, history } = detail.data
  const state = certificationState(cert)
  const accent = accentOf(cert.trackAccent)
  const activeAttempt = cert.userState.activeAttemptId
  const levelName = cert.level ? t(levelLabel(cert.level)!) : null
  const rules = [
    t('Timed, closed-book assessment — the timer starts as soon as you begin.'),
    t('Every question is multiple-select. Select all correct options; partial matches score zero.'),
    t('You need {pass}% to pass. {questions} questions in {minutes} minutes.', {
      pass: cert.passScore,
      questions: cert.questionCount,
      minutes: cert.durationMinutes,
    }),
    t('A pass issues a badge valid for {months} months. New versions supersede older badges.', {
      months: cert.validMonths,
    }),
    levelName
      ? t('All {level}-level lessons and knowledge checks must be completed before you can start.', {
          level: levelName,
        })
      : t('All lessons and knowledge checks in the module must be completed before you can start.'),
  ]

  const cta = () => {
    if (activeAttempt) {
      return (
        <button type="button" className="btn btn-brand w-full" onClick={() => navigate(`/attempts/${activeAttempt}`)}>
          {t('Resume exam')} <ArrowRight className="size-4" />
        </button>
      )
    }
    if (cert.userState.eligible) {
      return (
        <button
          type="button"
          className="btn btn-brand w-full"
          onClick={() => start.mutate()}
          disabled={start.isPending}
        >
          {start.isPending ? t('Preparing exam…') : cert.userState.expired ? t('Retake exam') : t('Start exam')}
          {!start.isPending && <PlayCircle className="size-4" />}
        </button>
      )
    }
    if (cert.userState.passed) {
      return (
        <div className="rounded-xl border border-mint/20 bg-mint-soft px-4 py-3 text-center text-[0.78rem] font-medium text-mint">
          <BadgeCheck className="mx-auto mb-1 size-4" />
          {t('Certified until {date}', { date: formatDate(cert.userState.badgeExpiresAt) })}
        </div>
      )
    }
    return (
      <Link to={cert.moduleId ? `/modules/${cert.moduleId}` : '/learn'} className="btn btn-primary w-full">
        {t('Complete the module')} <ArrowRight className="size-4" />
      </Link>
    )
  }

  return (
    <div className="space-y-7">
      <Link
        to="/certifications"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" /> {t('Certification catalogue')}
      </Link>

      <header className="relative overflow-hidden rounded-[1.6rem] border border-line bg-surface p-6 sm:p-8">
        <div
          className="absolute -right-24 -top-28 size-80 rounded-full opacity-20 blur-3xl"
          style={{ background: accent.gradient }}
        />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em]"
                style={{ background: accent.soft, color: accent.ink }}
              >
                {pick(cert.trackName, cert.trackNameZh) || t('Certification')}
              </span>
              <span className="chip">v{cert.version}</span>
              {levelLabel(cert.level) && <span className="chip">{t(levelLabel(cert.level)!)}</span>}
              <StateChip tone={state.tone}>{t(state.label)}</StateChip>
            </div>
            <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-[2.3rem]">
              {pick(cert.title, cert.titleZh)}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
              {pick(cert.description, cert.descriptionZh)}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.75rem] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" /> {pick(cert.moduleTitle, cert.moduleTitleZh)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" /> {t('Version {version}', { version: cert.version })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" /> {t('Valid {months} months', { months: cert.validMonths })}
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-paper/60 p-5 text-center">
            <div className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted">{t('Pass score')}</div>
            <div className="mt-1 text-4xl font-semibold tracking-tight" style={{ color: accent.main }}>
              {cert.passScore}%
            </div>
            <div className="mt-1 text-[0.68rem] text-muted">
              {t('{count} of {total} questions', {
                count: Math.ceil((cert.passScore / 100) * cert.questionCount),
                total: cert.questionCount,
              })}
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-7 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-7">
          <section className="card p-5">
            <div className="eyebrow">{t('Assessment rules')}</div>
            <ul className="mt-3 space-y-2.5">
              {rules.map((rule) => (
                <li key={rule} className="flex gap-2.5 text-[0.83rem] leading-relaxed text-ink/80">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-mint" strokeWidth={2.2} />
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="eyebrow">{t('Your record')}</div>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">{t('Attempt history')}</h2>
              </div>
              <span className="text-[0.68rem] text-muted">{t('Version locked at the time of attempt')}</span>
            </div>
            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-5 py-8 text-center text-sm text-muted">
                {t('No attempts yet.')}{' '}
                {cert.userState.eligible ? t('You are ready to start.') : t('Complete the module first.')}
              </div>
            ) : (
              <div className="card overflow-hidden">
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{t('Started')}</th>
                        <th>{t('Submitted')}</th>
                        <th>{t('Score')}</th>
                        <th>{t('Outcome')}</th>
                        <th>{t('Status')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((attempt) => (
                        <tr key={attempt.id}>
                          <td className="text-[0.78rem] text-muted">{formatDateTime(attempt.startedAt)}</td>
                          <td className="text-[0.78rem] text-muted">{formatDateTime(attempt.submittedAt)}</td>
                          <td className="font-semibold">{attempt.score != null ? `${attempt.score}%` : '—'}</td>
                          <td>
                            {attempt.passed === true && <span className="chip chip-mint">{t('Passed')}</span>}
                            {attempt.passed === false && <span className="chip chip-rose">{t('Not passed')}</span>}
                            {attempt.passed == null && <span className="chip">—</span>}
                          </td>
                          <td className="text-[0.75rem] text-muted">{t(statusLabel(attempt.status))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="card p-5">
            <div className="eyebrow">{t('Exam details')}</div>
            <div className="mt-3 space-y-3 text-[0.8rem]">
              {[
                { label: 'Questions', value: String(cert.questionCount), icon: Target },
                { label: 'Time limit', value: t('{count} minutes', { count: cert.durationMinutes }), icon: Clock },
                { label: 'Pass mark', value: `${cert.passScore}%`, icon: ShieldCheck },
                { label: 'Valid for', value: t('{count} months', { count: cert.validMonths }), icon: BadgeCheck },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between border-b border-line/70 pb-2.5 last:border-0 last:pb-0">
                  <span className="inline-flex items-center gap-2 text-muted">
                    <item.icon className="size-3.5" /> {t(item.label)}
                  </span>
                  <span className="font-semibold">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-5">{cta()}</div>
            {start.isError && (
              <div className="mt-3">
                <InlineError message={start.error instanceof Error ? start.error.message : t('Unable to start exam.')} />
              </div>
            )}

            {!cert.userState.eligible && !cert.userState.passed && cert.userState.ineligibleReason && (
              <div className="mt-3 flex gap-2 rounded-xl bg-paper px-3.5 py-3 text-[0.72rem] leading-relaxed text-muted">
                <Lock className="mt-0.5 size-3.5 shrink-0" />
                {t(cert.userState.ineligibleReason)}
              </div>
            )}
            {cert.userState.expired && (
              <div className="mt-3 flex gap-2 rounded-xl bg-rose-soft px-3.5 py-3 text-[0.72rem] leading-relaxed text-rose">
                <RotateCcw className="mt-0.5 size-3.5 shrink-0" />
                {t('Your previous badge expired. You can retake this version while it remains active.')}
              </div>
            )}
          </div>

          {cert.userState.bestScore != null && (
            <div className="rounded-2xl border border-line bg-surface/70 p-4">
              <div className="eyebrow">{t('Best score')}</div>
              <div className="mt-1 flex items-end justify-between">
                <div className="text-3xl font-semibold">{cert.userState.bestScore}%</div>
                <div className="text-[0.7rem] text-muted">
                  {t('across {count} attempts', { count: history.length })}
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-line bg-surface/70 p-4 text-[0.72rem] leading-relaxed text-muted">
            <div className="eyebrow">{t('Version policy')}</div>
            <p className="mt-2">
              {t('Badges are pinned to the version you passed. When a new version becomes active, this badge is marked superseded and expires at the end of its validity window. Retake the current version to stay certified.')}
            </p>
          </div>
        </aside>
      </div>

      {user?.role === 'ADMIN' && (
        <div className="text-[0.7rem] text-muted">
          {t('Admin view: certification id')} <span className="font-mono">{cert.id}</span>
        </div>
      )}
    </div>
  )
}
