import { useQueries, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Layers, Sparkles, Target } from 'lucide-react'
import { api } from '../lib/api'
import { accentOf, cn } from '../lib/ui'
import { TrackGlyph } from '../components/TrackGlyph'
import { EmptyState, SectionHeading } from '../components/Ui'
import { useI18n } from '../i18n'

export function LearnPage() {
  const { t, pick } = useI18n()
  const tracks = useQuery({ queryKey: ['tracks'], queryFn: api.tracks.list })
  const details = useQueries({
    queries: (tracks.data ?? []).map((track) => ({
      queryKey: ['track', track.code],
      queryFn: () => api.tracks.get(track.code),
    })),
  })

  if (tracks.isLoading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-24" />
        <div className="skeleton h-72" />
        <div className="skeleton h-72" />
      </div>
    )
  }

  if (tracks.isError || !tracks.data) {
    return <EmptyState title={t('Could not load learning paths')} description={t('Please refresh the page.')} />
  }

  const totalModules = tracks.data.reduce((sum, track) => sum + track.moduleCount, 0)
  const totalLessons = tracks.data.reduce((sum, track) => sum + track.lessonCount, 0)

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="eyebrow">{t('Curriculum')}</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.4rem]">{t('Learning paths')}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {t('Three tracks, built for delivery. Watch our experts, read the summary, then prove the concept with an immediate knowledge check.')}
          </p>
        </div>
        <div className="flex gap-6 rounded-2xl border border-line bg-surface px-5 py-3.5">
          <div>
            <div className="text-xl font-semibold">{tracks.data.length}</div>
            <div className="text-[0.62rem] uppercase tracking-[0.14em] text-muted">{t('Tracks')}</div>
          </div>
          <div className="border-l border-line pl-6">
            <div className="text-xl font-semibold">{totalModules}</div>
            <div className="text-[0.62rem] uppercase tracking-[0.14em] text-muted">{t('Modules')}</div>
          </div>
          <div className="border-l border-line pl-6">
            <div className="text-xl font-semibold">{totalLessons}</div>
            <div className="text-[0.62rem] uppercase tracking-[0.14em] text-muted">{t('Lessons')}</div>
          </div>
        </div>
      </header>

      <div className="space-y-5">
        {tracks.data.map((track, index) => {
          const detail = details[index]?.data
          const accent = accentOf(track.accent)
          return (
            <Link
              key={track.id}
              to={`/learn/${track.code}`}
              className="card card-hover group relative overflow-hidden p-0"
            >
              <div
                className="absolute left-0 top-0 h-full w-1.5"
                style={{ background: accent.gradient }}
              />
              <div className="grid gap-6 p-6 pl-8 lg:grid-cols-[1.5fr_1fr] lg:items-center lg:p-8 lg:pl-10">
                <div>
                  <div className="flex items-center gap-3">
                    <TrackGlyph icon={track.icon} accent={track.accent} size="md" />
                    <div>
                      <div className="eyebrow">{t(track.code === 'business' ? 'Business knowledge' : track.code === 'technology' ? 'Technology' : 'Process & standards')}</div>
                      <h2 className="mt-0.5 text-xl font-semibold tracking-tight group-hover:text-brand">
                        {pick(track.name, track.nameZh)}
                      </h2>
                    </div>
                  </div>
                  <p className="mt-4 text-sm font-medium text-ink/80">{pick(track.tagline, track.taglineZh)}</p>
                  <p className="mt-1.5 max-w-2xl text-[0.83rem] leading-relaxed text-muted">
                    {pick(track.description, track.descriptionZh)}
                  </p>

                  {detail && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {detail.modules.slice(0, 5).map((module) => {
                        const title = pick(module.title, module.titleZh)
                        return (
                          <span
                            key={module.id}
                            className="rounded-full border border-line bg-paper/70 px-2.5 py-1 text-[0.68rem] font-medium text-muted"
                          >
                            {title.length > 34 ? `${title.slice(0, 34)}…` : title}
                          </span>
                        )
                      })}
                      {detail.modules.length > 5 && (
                        <span className="rounded-full px-2 py-1 text-[0.68rem] font-medium text-muted">
                          +{detail.modules.length - 5} {t('more')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-5 border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <div className="space-y-2 text-[0.78rem] text-muted">
                    <div className="flex items-center gap-2">
                      <Layers className="size-3.5" /> {t('{count} modules', { count: track.moduleCount })}
                    </div>
                    <div className="flex items-center gap-2">
                      <BookOpen className="size-3.5" /> {t('{count} lessons', { count: track.lessonCount })}
                    </div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="size-3.5" /> {t('{count} knowledge checks', { count: track.lessonCount })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-semibold tracking-tight" style={{ color: accent.main }}>
                      {track.progressPercent}%
                    </div>
                    <div className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                      {t('{done} of {total} done', { done: track.completedLessons, total: track.lessonCount })}
                    </div>
                    <div className="progress-track mt-2 w-32">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.max(3, track.progressPercent)}%`, background: accent.main }}
                      />
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 text-[0.72rem] font-semibold text-ink">
                      {t('Open path')} <ArrowRight className="size-3.5" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      <section className="rounded-[1.4rem] border border-line bg-surface p-6">
        <SectionHeading eyebrow={t('Method')} title={t('How a module works')} />
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            {
              icon: Sparkles,
              step: '01',
              title: 'Absorb the expert view',
              text: 'Watch the internal video or read the distilled summary, then scan the key takeaways.',
            },
            {
              icon: Target,
              step: '02',
              title: 'Practise immediately',
              text: 'Each lesson ends with a multi-select knowledge check with instant explanations.',
            },
            {
              icon: BookOpen,
              step: '03',
              title: 'Unlock the certification',
              text: 'Complete every lesson to unlock a timed, versioned exam and earn your badge.',
            },
          ].map((item, index) => (
            <div
              key={item.step}
              className={cn(
                'relative rounded-2xl border border-line/70 bg-paper/50 p-5',
                index === 1 && 'bg-paper/80',
              )}
            >
              <div className="flex items-center justify-between">
                <item.icon className="size-5 text-brand" strokeWidth={1.7} />
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-muted/60">
                  {item.step}
                </span>
              </div>
              <div className="mt-4 text-sm font-semibold">{t(item.title)}</div>
              <p className="mt-1 text-[0.78rem] leading-relaxed text-muted">{t(item.text)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
