import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Clock,
  GraduationCap,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { accentOf, certificationState, daysUntil, formatDate } from '../lib/ui'
import { ProgressRing } from '../components/ProgressRing'
import { BadgeCard } from '../components/BadgeCard'
import { TrackGlyph } from '../components/TrackGlyph'
import { EmptyState, SectionHeading, StateChip } from '../components/Ui'
import { useI18n } from '../i18n'

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const { t, pick } = useI18n()
  const { user } = useAuth()
  const overview = useQuery({ queryKey: ['overview'], queryFn: api.overview })
  const tracks = useQuery({ queryKey: ['tracks'], queryFn: api.tracks.list })

  if (overview.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-72 rounded-[1.8rem]" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="skeleton h-36" />
          <div className="skeleton h-36" />
          <div className="skeleton h-36" />
        </div>
      </div>
    )
  }

  if (overview.isError || !overview.data) {
    return (
      <EmptyState title={t('Could not load your dashboard')} description={t('Please refresh the page.')} />
    )
  }

  const data = overview.data
  const overall = data.stats.lessonsTotal
    ? Math.round((data.stats.lessonsCompleted / data.stats.lessonsTotal) * 100)
    : 0
  const firstName = (user?.displayName ?? data.user.displayName).split(' ')[0]
  const certifications = [...data.certifications]
    .sort((a, b) => Number(b.userState.eligible) - Number(a.userState.eligible))
    .slice(0, 3)
  const nextBadges = [...data.badges].sort((a, b) => {
    if (a.status === b.status) return new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()
    return a.status === 'ACTIVE' ? -1 : 1
  })

  return (
    <div className="space-y-9">
      <section className="hero-panel animate-rise rounded-[1.8rem] p-6 sm:p-8 lg:p-10">
        <div className="relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,19rem)] lg:items-center">
          <div className="min-w-0">
            <div className="eyebrow panel-faint">{t('Your learning cockpit')}</div>
            <h1 className="mt-2.5 text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-4xl">
              {t(greeting())}, {firstName}.
              <br />
              <span className="display-accent text-[color:var(--tkc-panel-accent)]">
                {data.continueLearning.length > 0
                  ? t('Pick up where you left off.')
                  : t('Start something new.')}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed panel-muted">
              {data.continueLearning.length > 0
                ? t(
                    'Small sessions compound. Finish a lesson, pass its knowledge check, and keep your certification path moving.',
                  )
                : t('You are all caught up. Choose a learning path below and build your first certification.')}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              {data.continueLearning[0] ? (
                <Link
                  to={`/lessons/${data.continueLearning[0].lessonId}`}
                  className="btn btn-brand"
                >
                  {t('Continue learning')}
                  <ArrowRight className="size-4" />
                </Link>
              ) : (
                <Link to="/learn" className="btn btn-brand">
                  {t('Explore tracks')}
                  <ArrowRight className="size-4" />
                </Link>
              )}
              <Link
                to="/certifications"
                className="btn-panel"
              >
                {t('Certification catalogue')}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border panel-line panel-chip p-5 backdrop-blur">
            <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col">
              <ProgressRing
                value={overall}
                size={112}
                stroke={9}
                color="var(--tkc-panel-accent)"
                trackColor="var(--tkc-panel-line)"
              >
                <div className="text-center">
                  <div className="text-2xl font-semibold tabular-nums">{overall}%</div>
                  <div className="mt-0.5 text-[0.58rem] uppercase tracking-[0.16em] panel-faint">
                    {t('Curriculum')}
                  </div>
                </div>
              </ProgressRing>
              <div className="grid w-full grid-cols-3 gap-3 sm:flex-1">
                {[
                  { value: data.stats.lessonsCompleted, label: t('Lessons completed') },
                  { value: data.stats.activeBadges, label: t('Active badges') },
                  { value: data.stats.certificationsAvailable, label: t('Exams unlocked') },
                ].map((item) => (
                  <div key={item.label} className="text-center sm:text-left">
                    <div className="text-xl font-semibold tabular-nums">{item.value}</div>
                    <div className="mt-0.5 text-[0.7rem] leading-snug panel-faint">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow={t('Next up')}
          title={t('Continue learning')}
          action={
            <Link to="/learn" className="text-sm font-semibold text-brand hover:underline">
              {t('All learning paths')}
            </Link>
          }
        />
        {data.continueLearning.length === 0 ? (
          <EmptyState
            title={t('Every lesson is complete')}
            description={t('You have finished the current curriculum. Retake a certification or explore a new track.')}
            action={
              <Link to="/certifications" className="btn btn-primary">
                {t('View certifications')}
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {data.continueLearning.map((item) => {
              const accent = accentOf(item.trackAccent)
              return (
                <Link
                  key={item.lessonId}
                  to={`/lessons/${item.lessonId}`}
                  className="card card-hover group flex flex-col p-5"
                >
                  <div className="flex items-start justify-between">
                    <TrackGlyph icon={item.trackCode === 'technology' ? 'cpu' : item.trackCode === 'process' ? 'git-branch' : 'landmark'} accent={item.trackAccent} size="sm" />
                    <span
                      className="rounded-full px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.12em]"
                      style={{ background: accent.soft, color: accent.ink }}
                    >
                      {t(item.trackCode === 'business' ? 'Business knowledge' : item.trackCode === 'technology' ? 'Technology' : 'Process & standards')}
                    </span>
                  </div>
                  <div className="mt-4 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    {pick(item.moduleTitle, item.moduleTitleZh)}
                  </div>
                  <h3 className="mt-1.5 text-[1.02rem] font-semibold leading-snug group-hover:text-brand">
                    {pick(item.lessonTitle, item.lessonTitleZh)}
                  </h3>
                  <div className="mt-auto pt-5">
                    <div className="flex items-center justify-between text-[0.7rem] font-medium text-muted">
                      <span>{t(item.status === 'IN_PROGRESS' ? 'In progress' : 'Not started')}</span>
                      <span>{t('{count}% module', { count: item.progressPercent })}</span>
                    </div>
                    <div className="progress-track mt-1.5">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.max(4, item.progressPercent)}%`, background: accent.main }}
                      />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <section>
          <SectionHeading
            eyebrow={t('Prove it')}
            title={t('Certifications to unlock')}
            description={t('Each badge is versioned and valid for a fixed period.')}
            action={
              <Link to="/certifications" className="text-sm font-semibold text-brand hover:underline">
                {t('View all')}
              </Link>
            }
          />
          <div className="space-y-3">
            {certifications.length === 0 && (
              <EmptyState
                title={t('No active certifications')}
                description={t('New certifications will appear here.')}
              />
            )}
            {certifications.map((cert) => {
              const state = certificationState(cert)
              const accent = accentOf(cert.trackAccent)
              return (
                <Link
                  key={cert.id}
                  to={`/certifications/${cert.id}`}
                  className="card card-hover flex items-center gap-4 p-4"
                >
                  <div
                    className="grid size-11 shrink-0 place-items-center rounded-2xl"
                    style={{ background: accent.soft, color: accent.main }}
                  >
                    <BadgeCheck className="size-5" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-muted">
                        {pick(cert.trackName, cert.trackNameZh)} · v{cert.version}
                      </span>
                      <StateChip tone={state.tone}>{t(state.label)}</StateChip>
                    </div>
                    <h3 className="mt-1 truncate text-[0.95rem] font-semibold">
                      {pick(cert.title, cert.titleZh)}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[0.7rem] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Target className="size-3" /> {t('{count}% to pass', { count: cert.passScore })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" /> {t('{count} min', { count: cert.durationMinutes })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="size-3" /> {t('{count} questions', { count: cert.questionCount })}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 text-muted/60" />
                </Link>
              )
            })}
          </div>
        </section>

        <section className="space-y-6">
          <div>
            <SectionHeading
              eyebrow={t('Your shelf')}
              title={t('Recent badges')}
              action={
                <Link to="/badges" className="text-sm font-semibold text-brand hover:underline">
                  {t('All badges')}
                </Link>
              }
            />
            {nextBadges.length === 0 ? (
              <EmptyState
                title={t('No badges yet')}
                description={t('Pass a certification exam to earn your first versioned badge.')}
                action={
                  <Link to="/certifications" className="btn btn-primary btn-sm">
                    {t('Find an exam')}
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {nextBadges.slice(0, 2).map((badge) => (
                  <BadgeCard key={badge.id} badge={badge} />
                ))}
              </div>
            )}
          </div>

          {data.expiringSoon.length > 0 && (
            <div className="rounded-[1.2rem] border border-gold/25 bg-gold-soft/60 p-4">
              <div className="flex items-center gap-2 text-gold">
                <Sparkles className="size-4" />
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em]">{t('Expiring soon')}</span>
              </div>
              <div className="mt-3 space-y-2.5">
                {data.expiringSoon.map((item) => (
                  <div key={`${item.certificationTitle}-${item.version}`} className="text-sm">
                    <div className="font-semibold text-ink">{pick(item.certificationTitle, item.certificationTitleZh)}</div>
                    <div className="text-[0.72rem] text-muted">
                      {t('v{version} · expires {date} · {days} days left', {
                        version: item.version,
                        date: formatDate(item.expiresAt),
                        days: daysUntil(item.expiresAt),
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {tracks.data && (
        <section>
          <SectionHeading
            eyebrow={t('Explore')}
            title={t('Learning paths')}
            action={
              <Link to="/learn" className="text-sm font-semibold text-brand hover:underline">
                {t('Open catalogue')}
              </Link>
            }
          />
          <div className="grid gap-4 md:grid-cols-3">
            {tracks.data.map((track) => {
              const accent = accentOf(track.accent)
              return (
                <Link
                  key={track.id}
                  to={`/learn/${track.code}`}
                  className="card card-hover group p-5"
                >
                  <div className="flex items-center justify-between">
                    <TrackGlyph icon={track.icon} accent={track.accent} />
                    <ArrowUpRight className="size-4 text-muted/50 transition group-hover:text-ink" />
                  </div>
                  <h3 className="mt-4 text-[1rem] font-semibold">{pick(track.name, track.nameZh)}</h3>
                  <p className="mt-1 line-clamp-2 text-[0.8rem] leading-relaxed text-muted">
                    {pick(track.tagline, track.taglineZh)}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-[0.7rem] font-medium text-muted">
                    <span>
                      {t('{modules} modules · {lessons} lessons', {
                        modules: track.moduleCount,
                        lessons: track.lessonCount,
                      })}
                    </span>
                    <span style={{ color: accent.main }}>{track.progressPercent}%</span>
                  </div>
                  <div className="progress-track mt-1.5">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.max(3, track.progressPercent)}%`, background: accent.main }}
                    />
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: GraduationCap, title: 'Learn by doing', text: 'Every lesson ends with a multi-select knowledge check.' },
          { icon: Trophy, title: 'Versioned badges', text: 'Certifications expire, so knowledge stays current.' },
          { icon: BadgeCheck, title: 'Team visibility', text: 'Admins see certification coverage by department.' },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-line bg-surface/70 p-4">
            <item.icon className="size-4 text-muted" strokeWidth={1.7} />
            <div className="mt-2.5 text-sm font-semibold">{t(item.title)}</div>
            <div className="mt-1 text-[0.75rem] leading-relaxed text-muted">{t(item.text)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
