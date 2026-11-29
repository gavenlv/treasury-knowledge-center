import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { BadgeCheck, Clock, Lock, RotateCcw, ShieldCheck, Target } from 'lucide-react'
import { api } from '../lib/api'
import { accentOf, certificationState, cn, formatDate, levelLabel } from '../lib/ui'
import { EmptyState, StateChip } from '../components/Ui'
import { useI18n } from '../i18n'

type Filter = 'all' | 'ready' | 'completed' | 'locked'

const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'ready', label: 'Ready to take' },
  { key: 'completed', label: 'Certified' },
  { key: 'locked', label: 'Locked' },
]

export function CertificationsPage() {
  const { t, pick } = useI18n()
  const certifications = useQuery({ queryKey: ['certifications'], queryFn: api.certifications.list })
  const [filter, setFilter] = useState<Filter>('all')

  if (certifications.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-24" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="skeleton h-56" />
          <div className="skeleton h-56" />
          <div className="skeleton h-56" />
          <div className="skeleton h-56" />
        </div>
      </div>
    )
  }

  if (certifications.isError || !certifications.data) {
    return <EmptyState title={t('Could not load certifications')} description={t('Please refresh the page.')} />
  }

  const all = certifications.data
  const counts = {
    ready: all.filter((cert) => cert.userState.eligible).length,
    completed: all.filter((cert) => cert.userState.passed).length,
    locked: all.filter((cert) => !cert.userState.eligible && !cert.userState.passed).length,
  }
  const visible = all.filter((cert) => {
    if (filter === 'ready') return cert.userState.eligible
    if (filter === 'completed') return cert.userState.passed
    if (filter === 'locked') return !cert.userState.eligible && !cert.userState.passed
    return true
  })

  return (
    <div className="space-y-7">
      <header>
        <div className="eyebrow">{t('Internal certification')}</div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.4rem]">{t('Certification catalogue')}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          {t('All assessments are timed, closed-book and multiple-select. A pass issues a versioned badge. When a new version is published, older badges show as superseded and eventually expire.')}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Ready to take', value: counts.ready, hint: 'Prerequisites complete', icon: ShieldCheck },
          { label: 'Certified', value: counts.completed, hint: 'Active badges', icon: BadgeCheck },
          { label: 'Locked', value: counts.locked, hint: 'Finish the module first', icon: Lock },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-4">
            <div className="grid size-10 place-items-center rounded-2xl bg-paper-deep text-muted">
              <stat.icon className="size-4" strokeWidth={1.8} />
            </div>
            <div>
              <div className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">{t(stat.label)}</div>
              <div className="mt-0.5 text-xl font-semibold">{stat.value}</div>
            </div>
            <div className="ml-auto text-right text-[0.65rem] text-muted">{t(stat.hint)}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-[0.75rem] font-semibold transition',
              filter === item.key
                ? 'border-brand/40 bg-brand-soft text-brand-deep'
                : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink',
            )}
          >
            {t(item.label)}
            {item.key !== 'all' && <span className="ml-1.5 opacity-60">{counts[item.key]}</span>}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={t('Nothing in this view')}
          description={t('Try another filter, or complete the prerequisite lessons to unlock more certifications.')}
          action={
            <Link to="/learn" className="btn btn-primary">
              {t('Go to learning')}
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((cert) => {
            const state = certificationState(cert)
            const accent = accentOf(cert.trackAccent)
            const badgeExpired = cert.userState.expired
            return (
              <Link
                key={cert.id}
                to={`/certifications/${cert.id}`}
                className="card card-hover group flex flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em]"
                      style={{ background: accent.soft, color: accent.ink }}
                    >
                      {pick(cert.trackName, cert.trackNameZh) || t('Certification')}
                    </span>
                    <span className="chip">v{cert.version}</span>
                    {levelLabel(cert.level) && <span className="chip">{t(levelLabel(cert.level)!)}</span>}
                  </div>
                  <StateChip tone={state.tone}>{t(state.label)}</StateChip>
                </div>

                <h2 className="mt-3.5 text-[1.1rem] font-semibold leading-snug group-hover:text-brand">
                  {pick(cert.title, cert.titleZh)}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-[0.8rem] leading-relaxed text-muted">
                  {pick(cert.description, cert.descriptionZh)}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-paper/70 p-3 text-[0.7rem]">
                  <div>
                    <div className="text-muted">{t('Pass')}</div>
                    <div className="mt-0.5 text-sm font-semibold">{cert.passScore}%</div>
                  </div>
                  <div>
                    <div className="text-muted">{t('Questions')}</div>
                    <div className="mt-0.5 text-sm font-semibold">{cert.questionCount}</div>
                  </div>
                  <div>
                    <div className="text-muted">{t('Time')}</div>
                    <div className="mt-0.5 text-sm font-semibold">{t('{count} min', { count: cert.durationMinutes })}</div>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  <div className="text-[0.7rem] text-muted">
                    {cert.userState.passed ? (
                      <span className="inline-flex items-center gap-1 text-mint">
                        <BadgeCheck className="size-3.5" /> {t('Valid until {date}', { date: formatDate(cert.userState.badgeExpiresAt) })}
                      </span>
                    ) : badgeExpired ? (
                      <span className="inline-flex items-center gap-1 text-rose">
                        <RotateCcw className="size-3.5" /> {t('Expired — retake available')}
                      </span>
                    ) : cert.userState.bestScore != null ? (
                      <span className="inline-flex items-center gap-1">
                        <Target className="size-3.5" /> {t('Best score {score}%', { score: cert.userState.bestScore })}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" /> {t('Valid for {months} months', { months: cert.validMonths })}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-ink">
                    {cert.userState.activeAttemptId
                      ? t('Resume attempt')
                      : cert.userState.eligible
                        ? t('Start exam')
                        : t('Details')}
                  </span>
                </div>

                {!cert.userState.eligible && cert.userState.ineligibleReason && !cert.userState.passed && (
                  <p className="mt-3 border-t border-line pt-3 text-[0.7rem] leading-relaxed text-muted">
                    {t(cert.userState.ineligibleReason)}
                  </p>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
