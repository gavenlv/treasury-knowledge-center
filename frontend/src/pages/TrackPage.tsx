import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BadgeCheck, BookOpen, Clock, Layers, Target } from 'lucide-react'
import { api } from '../lib/api'
import { accentOf, levelLabel } from '../lib/ui'
import { TrackGlyph } from '../components/TrackGlyph'
import { ProgressRing } from '../components/ProgressRing'
import { EmptyState } from '../components/Ui'
import { useI18n } from '../i18n'

export function TrackPage() {
  const { t } = useI18n()
  const { trackCode = '' } = useParams()
  const track = useQuery({ queryKey: ['track', trackCode], queryFn: () => api.tracks.get(trackCode) })

  if (track.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-56 rounded-[1.6rem]" />
        <div className="skeleton h-60" />
      </div>
    )
  }

  if (track.isError || !track.data) {
    return <EmptyState title={t('Learning path not found')} description={t('It may have been removed or renamed.')} />
  }

  const { track: info, modules } = track.data
  const accent = accentOf(info.accent)

  return (
    <div className="space-y-7">
      <Link to="/learn" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {t('All learning paths')}
      </Link>

      <header
        className="relative overflow-hidden rounded-[1.6rem] border p-6 sm:p-8"
        style={{ background: accent.soft, borderColor: `color-mix(in srgb, ${accent.main} 20%, transparent)` }}
      >
        <div
          className="absolute -right-24 -top-24 size-72 rounded-full opacity-40 blur-3xl"
          style={{ background: accent.gradient }}
        />
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <TrackGlyph icon={info.icon} accent={info.accent} size="lg" />
              <span
                className="rounded-full px-2.5 py-1 text-[0.64rem] font-bold uppercase tracking-[0.16em]"
                style={{ background: 'color-mix(in srgb, var(--color-surface) 65%, transparent)', color: accent.ink }}
              >
                {t('{modules} modules · {lessons} lessons', { modules: info.moduleCount, lessons: info.lessonCount })}
              </span>
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-[2.35rem]">{info.name}</h1>
            <p className="mt-2 text-[0.95rem] font-medium" style={{ color: accent.ink }}>
              {info.tagline}
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">{info.description}</p>
          </div>
          <div className="flex items-center gap-5 rounded-2xl bg-surface/70 p-5 backdrop-blur">
            <ProgressRing value={info.progressPercent} size={92} color={accent.main} trackColor="rgba(148,163,184,0.25)">
              <span className="text-lg font-semibold">{info.progressPercent}%</span>
            </ProgressRing>
            <div className="text-[0.75rem] text-muted">
              <div className="font-semibold text-ink">{t('Your progress')}</div>
              <div className="mt-1">
                {t('{done} of {total} lessons complete', { done: info.completedLessons, total: info.lessonCount })}
              </div>
              <div className="mt-0.5">{t('Finish them all to unlock certification.')}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((module, index) => (
          <Link
            key={module.id}
            to={`/modules/${module.id}`}
            className="card card-hover group flex flex-col p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[0.68rem] font-semibold text-muted/60">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="chip">{t(levelLabel(module.level) ?? module.level)}</span>
                {module.certification && (
                  <span className="chip chip-gold">
                    <BadgeCheck className="size-3" /> {t('Certified')}
                  </span>
                )}
              </div>
              <span className="text-[0.68rem] font-semibold" style={{ color: accent.main }}>
                {module.progressPercent}%
              </span>
            </div>

            <h2 className="mt-3 text-[1.05rem] font-semibold leading-snug group-hover:text-brand">
              {module.title}
            </h2>
            <p className="mt-1.5 line-clamp-2 text-[0.8rem] leading-relaxed text-muted">{module.summary}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.72rem] text-muted">
              <span className="inline-flex items-center gap-1">
                <BookOpen className="size-3.5" /> {t('{count} lessons', { count: module.lessonCount })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" /> {t('{count} min', { count: module.estimatedMinutes })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Target className="size-3.5" /> {t('{count} done', { count: module.completedLessons })}
              </span>
            </div>

            <div className="mt-auto flex items-center justify-between pt-5">
              <div className="progress-track w-full max-w-[70%]">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.max(3, module.progressPercent)}%`, background: accent.main }}
                />
              </div>
              <span className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-ink">
                {t('Open')} <ArrowRight className="size-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface px-5 py-4 text-[0.78rem] text-muted">
        <Layers className="size-4 text-muted" />
        <span>
          {t('Modules combine expert video, a distilled written summary and a multi-select knowledge check. Complete all lessons to unlock the module certification.')}
        </span>
      </div>
    </div>
  )
}
