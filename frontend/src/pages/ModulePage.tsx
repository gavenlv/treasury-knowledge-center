import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  Play,
  Target,
} from 'lucide-react'
import { api } from '../lib/api'
import { accentOf, cn, initials, initialsColor, levelLabel } from '../lib/ui'
import { ProgressRing } from '../components/ProgressRing'
import { EmptyState } from '../components/Ui'
import { useI18n } from '../i18n'

export function ModulePage() {
  const { t, pick, lang } = useI18n()
  const { moduleId = '' } = useParams()
  const module = useQuery({ queryKey: ['module', moduleId], queryFn: () => api.modules.get(moduleId) })

  if (module.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-8 w-56" />
        <div className="skeleton h-56 rounded-[1.6rem]" />
        <div className="skeleton h-72" />
      </div>
    )
  }

  if (module.isError || !module.data) {
    return <EmptyState title={t('Module not found')} description={t('It may have been moved or retired.')} />
  }

  const data = module.data
  const accent = accentOf(data.trackAccent)
  const certification = data.certification
  const outcomes =
    lang === 'zh' && data.outcomesZh?.length === data.outcomes.length ? data.outcomesZh : data.outcomes

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link to={`/learn/${data.trackCode}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-ink">
          <ArrowLeft className="size-4" /> {pick(data.trackName, data.trackNameZh)}
        </Link>
        <span className="text-muted/40">/</span>
        <span className="text-ink">{pick(data.title, data.titleZh)}</span>
      </div>

      <header className="relative overflow-hidden rounded-[1.6rem] border border-line bg-surface p-6 sm:p-8">
        <div
          className="absolute -right-28 -top-28 size-80 rounded-full opacity-25 blur-3xl"
          style={{ background: accent.gradient }}
        />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-1 text-[0.64rem] font-bold uppercase tracking-[0.14em]"
                style={{ background: accent.soft, color: accent.ink }}
              >
                {pick(data.trackName, data.trackNameZh)}
              </span>
              <span className="chip">{data.level}</span>
              {certification && (
                <span className="chip chip-gold">
                  <BadgeCheck className="size-3" /> {t('v{version} certification', { version: certification.version })}
                </span>
              )}
            </div>
            <h1 className="mt-4 max-w-3xl text-2xl font-semibold leading-tight tracking-tight sm:text-[2.1rem]">
              {pick(data.title, data.titleZh)}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
              {pick(data.description || data.summary, data.descriptionZh || data.summaryZh)}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.75rem] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" /> {t('{count} lessons', { count: data.lessons.length })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" /> {t('{count} min total', { count: data.estimatedMinutes })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Target className="size-3.5" /> {t('{count} completed', {
                  count: data.lessons.filter((lesson) => lesson.status === 'COMPLETED').length,
                })}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper/60 p-4">
            <ProgressRing value={data.progressPercent} size={80} color={accent.main} trackColor="rgba(148,163,184,0.25)">
              <span className="text-base font-semibold">{data.progressPercent}%</span>
            </ProgressRing>
            <div className="max-w-[9rem] text-[0.72rem] leading-relaxed text-muted">
              <div className="font-semibold text-ink">{t('Module progress')}</div>
              {t('Complete all lessons and checks to unlock the exam.')}
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-7 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-8">
          {data.videos.length > 0 && (
            <section>
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <div className="eyebrow">{t('From our experts')}</div>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">{t('Video library')}</h2>
                </div>
                <span className="text-[0.68rem] text-muted">{t('Opens on the corporate learning site')}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.videos.map((video) => (
                  <a
                    key={video.url}
                    href={video.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="card card-hover group overflow-hidden"
                  >
                    <div
                      className="relative flex h-24 items-center justify-center"
                      style={{ background: accent.gradient }}
                    >
                      <div className="grid size-11 place-items-center rounded-full bg-white/90 text-night shadow-lg transition group-hover:scale-105">
                        <Play className="ml-0.5 size-4 fill-night" strokeWidth={1.5} />
                      </div>
                      {video.duration && (
                        <span className="absolute bottom-2 right-2 rounded-full bg-night/80 px-2 py-0.5 text-[0.6rem] font-semibold text-white">
                          {video.duration}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-[0.88rem] font-semibold leading-snug">{pick(video.title, video.titleZh)}</h3>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className="grid size-5 place-items-center rounded-full text-[0.55rem] font-bold text-white"
                          style={{ background: initialsColor(video.speaker) }}
                        >
                          {initials(video.speaker)}
                        </span>
                        <span className="text-[0.68rem] text-muted">{video.speaker}</span>
                      </div>
                      {video.summary && (
                        <p className="mt-2 line-clamp-2 text-[0.72rem] leading-relaxed text-muted">{pick(video.summary, video.summaryZh)}</p>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold" style={{ color: accent.main }}>
                        {t('Watch')} <ExternalLink className="size-3" />
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="eyebrow">{t('Learn by doing')}</div>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">{t('Lessons')}</h2>
              </div>
              <span className="text-[0.68rem] text-muted">{t('Each lesson includes a knowledge check')}</span>
            </div>
            <div className="space-y-2.5">
              {data.lessons.map((lesson, index) => {
                const completed = lesson.status === 'COMPLETED'
                return (
                  <Link
                    key={lesson.id}
                    to={`/lessons/${lesson.id}`}
                    className="card card-hover group flex items-center gap-4 p-4"
                  >
                    <div
                      className={cn(
                        'grid size-9 shrink-0 place-items-center rounded-full text-[0.72rem] font-bold',
                        completed ? 'bg-mint text-white' : 'bg-paper-deep text-muted',
                      )}
                    >
                      {completed ? <Check className="size-4" strokeWidth={2.4} /> : index + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[0.92rem] font-semibold leading-snug group-hover:text-brand">
                          {pick(lesson.title, lesson.titleZh)}
                        </h3>
                        {lesson.status === 'IN_PROGRESS' && <span className="chip chip-brand">{t('In progress')}</span>}
                        {levelLabel(lesson.level) && <span className="chip">{t(levelLabel(lesson.level)!)}</span>}
                      </div>
                      {lesson.subtitle && <p className="mt-0.5 text-[0.75rem] text-muted">{pick(lesson.subtitle, lesson.subtitleZh)}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[0.68rem] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" /> {t('{count} min', { count: lesson.estimatedMinutes })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Target className="size-3" /> {t('{count} checks', { count: lesson.practiceCount })}
                          {lesson.practiceTotal > 0 &&
                            ` · ${t('{score}/{total} last score', {
                              score: lesson.practiceScore,
                              total: lesson.practiceTotal,
                            })}`}
                        </span>
                        {lesson.hasVideo && (
                          <span className="inline-flex items-center gap-1">
                            <Play className="size-3" /> {t('Video summary')}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                  </Link>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {data.outcomes.length > 0 && (
            <div className="card p-5">
              <div className="eyebrow">{t('Learning outcomes')}</div>
              <ul className="mt-3 space-y-2.5">
                {outcomes.map((outcome) => (
                  <li key={outcome} className="flex gap-2.5 text-[0.8rem] leading-relaxed text-ink/80">
                    <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: accent.main }} strokeWidth={2.5} />
                    {outcome}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {certification ? (
            <div className="relative overflow-hidden rounded-[1.35rem] feature-panel p-5">
              <div className="absolute -right-12 -top-16 size-40 rounded-full bg-gold/30 blur-2xl" />
              <div className="relative">
                <div className="flex items-center gap-2 text-[color:var(--tkc-panel-accent)]">
                  <BadgeCheck className="size-4" />
                  <span className="text-[0.62rem] font-bold uppercase tracking-[0.16em]">
                    {t('Module certification')}
                  </span>
                </div>
                <h3 className="mt-2.5 text-[1.05rem] font-semibold leading-snug">
                  {pick(certification.title, certification.titleZh)}
                </h3>
                <div className="mt-1 text-[0.68rem] panel-muted">
                  {t('Version {version}', { version: certification.version })}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t panel-line pt-4 text-[0.7rem]">
                  <div>
                    <div className="panel-faint">{t('Pass score')}</div>
                    <div className="mt-0.5 text-base font-semibold">{certification.passScore}%</div>
                  </div>
                  <div>
                    <div className="panel-faint">{t('Questions')}</div>
                    <div className="mt-0.5 text-base font-semibold">{certification.questionCount}</div>
                  </div>
                  <div>
                    <div className="panel-faint">{t('Time limit')}</div>
                    <div className="mt-0.5 text-base font-semibold">
                      {t('{count} min', { count: certification.durationMinutes })}
                    </div>
                  </div>
                  <div>
                    <div className="panel-faint">{t('Validity')}</div>
                    <div className="mt-0.5 text-base font-semibold">
                      {t('{count} months', { count: certification.validMonths })}
                    </div>
                  </div>
                </div>
                <Link to={`/certifications/${certification.id}`} className="btn btn-brand mt-5 w-full">
                  {t('View certification')}
                  <ArrowRight className="size-4" />
                </Link>
                <p className="mt-2.5 text-center text-[0.64rem] leading-relaxed panel-faint">
                  {t('Unlocked when every lesson in this module is complete.')}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-[1.35rem] border border-dashed border-line bg-surface/70 p-5 text-center">
              <BadgeCheck className="mx-auto size-5 text-muted" />
              <div className="mt-2 text-sm font-semibold">{t('Certification coming soon')}</div>
              <p className="mt-1 text-[0.72rem] leading-relaxed text-muted">
                {t('This module is part of the curriculum but does not yet have an assessment.')}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
