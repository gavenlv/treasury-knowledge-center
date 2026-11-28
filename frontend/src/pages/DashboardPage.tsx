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
      <section className="hero-panel animate-rise rounded-[1.8rem] p-6 text-white sm:p-8">
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.55fr_auto] lg:items-center">
          <div>
            <div className="eyebrow text-white/45">{t('Your learning cockpit')}</div>
            <h1 className="mt-2.5 text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-4xl">
              {t(greeting())}, {firstName}.
              <br />
              <span className="display-accent text-[#f2d9a4]">
                {data.continueLearning.length > 0
                  ? t('Pick up where you left off.')
                  : t('Start something new.')}
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/55">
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
                className="btn border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
              >
                {t('Certification catalogue')}
              </Link>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-5">
              <div>
                <div className="text-2xl font-semibold">{data.stats.lessonsCompleted}</div>
                <div className="mt-0.5 text-[0.64rem] uppercase tracking-[0.16em] text-white/40">
                  {t('Lessons completed')}
                </div>
              </div>
              <div>
                <div className="text-2xl font-semibold">{data.stats.activeBadges}</div>
                <div className="mt-0.5 text-[0.64rem] uppercase tracking-[0.16em] text-white/40">
                  {t('Active badges')}
                </div>
              </div>
              <div>
                <div className="text-2xl font-semibold">{data.stats.certificationsAvailable}</div>
                <div className="mt-0.5 text-[0.64rem] uppercase tracking-[0.16em] text-white/40">
                  {t('Exams unlocked')}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="rounded-full border border-white/10 bg-white/[0.04] p-3 backdrop-blur">
              <ProgressRing value={overall} size={150} stroke={10} color="#f2d9a4" trackColor="rgba(255,255,255,0.12)">
                <div className="text-center">
                  <div className="text-3xl font-semibold">{overall}%</div>
                  <div className="mt-0.5 text-[0.6rem] uppercase tracking-[0.18em] text-white/45">
                    {t('Curriculum')}
                  </div>
                </div>
              </ProgressRing>
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Next up"
          title="Continue learning"
          action={
            <Link to="/learn" className="text-sm font-semibold text-brand hover:underline">
              All learning paths
            </Link>
          }
        />
        {data.continueLearning.length === 0 ? (
          <EmptyState
            title="Every lesson is complete"
            description="You have finished the current curriculum. Retake a certification or explore a new track."
            action={
              <Link to="/certifications" className="btn btn-primary">
                View certifications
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
                      {item.trackName}
                    </span>
                  </div>
                  <div className="mt-4 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    {item.moduleTitle}
                  </div>
                  <h3 className="mt-1.5 text-[1.02rem] font-semibold leading-snug group-hover:text-brand">
                    {item.lessonTitle}
                  </h3>
                  <div className="mt-auto pt-5">
                    <div className="flex items-center justify-between text-[0.7rem] font-medium text-muted">
                      <span>{item.status === 'IN_PROGRESS' ? 'In progress' : 'Not started'}</span>
                      <span>{item.progressPercent}% module</span>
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
            eyebrow="Prove it"
            title="Certifications to unlock"
            description="Each badge is versioned and valid for a fixed period."
            action={
              <Link to="/certifications" className="text-sm font-semibold text-brand hover:underline">
                View all
              </Link>
            }
          />
          <div className="space-y-3">
            {certifications.length === 0 && (
              <EmptyState title="No active certifications" description="New certifications will appear here." />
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
                        {cert.trackName} · v{cert.version}
                      </span>
                      <StateChip tone={state.tone}>{state.label}</StateChip>
                    </div>
                    <h3 className="mt-1 truncate text-[0.95rem] font-semibold">{cert.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[0.7rem] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Target className="size-3" /> {cert.passScore}% to pass
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" /> {cert.durationMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="size-3" /> {cert.questionCount} questions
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
              eyebrow="Your shelf"
              title="Recent badges"
              action={
                <Link to="/badges" className="text-sm font-semibold text-brand hover:underline">
                  All badges
                </Link>
              }
            />
            {nextBadges.length === 0 ? (
              <EmptyState
                title="No badges yet"
                description="Pass a certification exam to earn your first versioned badge."
                action={
                  <Link to="/certifications" className="btn btn-primary btn-sm">
                    Find an exam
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
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em]">Expiring soon</span>
              </div>
              <div className="mt-3 space-y-2.5">
                {data.expiringSoon.map((item) => (
                  <div key={`${item.certificationTitle}-${item.version}`} className="text-sm">
                    <div className="font-semibold text-ink">{item.certificationTitle}</div>
                    <div className="text-[0.72rem] text-muted">
                      v{item.version} · expires {formatDate(item.expiresAt)} · {daysUntil(item.expiresAt)} days left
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
            eyebrow="Explore"
            title="Learning paths"
            action={
              <Link to="/learn" className="text-sm font-semibold text-brand hover:underline">
                Open catalogue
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
                  <h3 className="mt-4 text-[1rem] font-semibold">{track.name}</h3>
                  <p className="mt-1 line-clamp-2 text-[0.8rem] leading-relaxed text-muted">{track.tagline}</p>
                  <div className="mt-4 flex items-center justify-between text-[0.7rem] font-medium text-muted">
                    <span>
                      {track.moduleCount} modules · {track.lessonCount} lessons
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
            <div className="mt-2.5 text-sm font-semibold">{item.title}</div>
            <div className="mt-1 text-[0.75rem] leading-relaxed text-muted">{item.text}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
