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

export function ModulePage() {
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
    return <EmptyState title="Module not found" description="It may have been moved or retired." />
  }

  const data = module.data
  const accent = accentOf(data.trackAccent)
  const certification = data.certification

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link to={`/learn/${data.trackCode}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-ink">
          <ArrowLeft className="size-4" /> {data.trackName}
        </Link>
        <span className="text-muted/40">/</span>
        <span className="text-ink">{data.title}</span>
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
                {data.trackName}
              </span>
              <span className="chip">{data.level}</span>
              {certification && (
                <span className="chip chip-gold">
                  <BadgeCheck className="size-3" /> v{certification.version} certification
                </span>
              )}
            </div>
            <h1 className="mt-4 max-w-3xl text-2xl font-semibold leading-tight tracking-tight sm:text-[2.1rem]">
              {data.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{data.description || data.summary}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.75rem] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" /> {data.lessons.length} lessons
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" /> {data.estimatedMinutes} min total
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Target className="size-3.5" /> {data.lessons.filter((lesson) => lesson.status === 'COMPLETED').length}{' '}
                completed
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper/60 p-4">
            <ProgressRing value={data.progressPercent} size={80} color={accent.main} trackColor="#ffffff">
              <span className="text-base font-semibold">{data.progressPercent}%</span>
            </ProgressRing>
            <div className="max-w-[9rem] text-[0.72rem] leading-relaxed text-muted">
              <div className="font-semibold text-ink">Module progress</div>
              Complete all lessons and checks to unlock the exam.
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
                  <div className="eyebrow">From our experts</div>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">Video library</h2>
                </div>
                <span className="text-[0.68rem] text-muted">Opens on the corporate learning site</span>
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
                      <div className="grid size-11 place-items-center rounded-full bg-white/90 text-ink shadow-lg transition group-hover:scale-105">
                        <Play className="ml-0.5 size-4 fill-ink" strokeWidth={1.5} />
                      </div>
                      {video.duration && (
                        <span className="absolute bottom-2 right-2 rounded-full bg-ink/80 px-2 py-0.5 text-[0.6rem] font-semibold text-white">
                          {video.duration}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-[0.88rem] font-semibold leading-snug">{video.title}</h3>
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
                        <p className="mt-2 line-clamp-2 text-[0.72rem] leading-relaxed text-muted">{video.summary}</p>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold" style={{ color: accent.main }}>
                        Watch <ExternalLink className="size-3" />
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
                <div className="eyebrow">Learn by doing</div>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">Lessons</h2>
              </div>
              <span className="text-[0.68rem] text-muted">Each lesson includes a knowledge check</span>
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
                          {lesson.title}
                        </h3>
                        {lesson.status === 'IN_PROGRESS' && <span className="chip chip-brand">In progress</span>}
                        {levelLabel(lesson.level) && <span className="chip">{levelLabel(lesson.level)}</span>}
                      </div>
                      {lesson.subtitle && <p className="mt-0.5 text-[0.75rem] text-muted">{lesson.subtitle}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[0.68rem] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" /> {lesson.estimatedMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Target className="size-3" /> {lesson.practiceCount} checks
                          {lesson.practiceTotal > 0 &&
                            ` · ${lesson.practiceScore}/${lesson.practiceTotal} last score`}
                        </span>
                        {lesson.hasVideo && (
                          <span className="inline-flex items-center gap-1">
                            <Play className="size-3" /> Video summary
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
              <div className="eyebrow">Learning outcomes</div>
              <ul className="mt-3 space-y-2.5">
                {data.outcomes.map((outcome) => (
                  <li key={outcome} className="flex gap-2.5 text-[0.8rem] leading-relaxed text-ink/80">
                    <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: accent.main }} strokeWidth={2.5} />
                    {outcome}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {certification ? (
            <div className="relative overflow-hidden rounded-[1.35rem] bg-ink p-5 text-white">
              <div className="absolute -right-12 -top-16 size-40 rounded-full bg-gold/30 blur-2xl" />
              <div className="relative">
                <div className="flex items-center gap-2 text-[#f2d9a4]">
                  <BadgeCheck className="size-4" />
                  <span className="text-[0.62rem] font-bold uppercase tracking-[0.16em]">
                    Module certification
                  </span>
                </div>
                <h3 className="mt-2.5 text-[1.05rem] font-semibold leading-snug">{certification.title}</h3>
                <div className="mt-1 text-[0.68rem] text-white/45">Version {certification.version}</div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-[0.7rem]">
                  <div>
                    <div className="text-white/40">Pass score</div>
                    <div className="mt-0.5 text-base font-semibold">{certification.passScore}%</div>
                  </div>
                  <div>
                    <div className="text-white/40">Questions</div>
                    <div className="mt-0.5 text-base font-semibold">{certification.questionCount}</div>
                  </div>
                  <div>
                    <div className="text-white/40">Time limit</div>
                    <div className="mt-0.5 text-base font-semibold">{certification.durationMinutes} min</div>
                  </div>
                  <div>
                    <div className="text-white/40">Validity</div>
                    <div className="mt-0.5 text-base font-semibold">{certification.validMonths} months</div>
                  </div>
                </div>
                <Link to={`/certifications/${certification.id}`} className="btn btn-brand mt-5 w-full">
                  View certification
                  <ArrowRight className="size-4" />
                </Link>
                <p className="mt-2.5 text-center text-[0.64rem] leading-relaxed text-white/35">
                  Unlocked when every lesson in this module is complete.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-[1.35rem] border border-dashed border-line bg-surface/70 p-5 text-center">
              <BadgeCheck className="mx-auto size-5 text-muted" />
              <div className="mt-2 text-sm font-semibold">Certification coming soon</div>
              <p className="mt-1 text-[0.72rem] leading-relaxed text-muted">
                This module is part of the curriculum but does not yet have an assessment.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
