import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { BadgeCheck, BookOpen, FolderOpen, Loader2, Search, X } from 'lucide-react'
import { api } from '../lib/api'
import type { SearchHit } from '../lib/types'
import { useI18n } from '../i18n'
import { cn } from '../lib/ui'

const typeMeta = {
  lesson: { icon: BookOpen, label: 'Lesson' },
  module: { icon: FolderOpen, label: 'Module' },
  certification: { icon: BadgeCheck, label: 'Certification' },
} as const

function destination(hit: SearchHit): string | null {
  if (hit.type === 'lesson' && hit.lessonId) return `/lessons/${hit.lessonId}`
  if (hit.type === 'module' && hit.moduleId) return `/modules/${hit.moduleId}`
  if (hit.type === 'certification' && hit.certificationId) return `/certifications/${hit.certificationId}`
  return null
}

export function SearchBox({ dark = true, onNavigate }: { dark?: boolean; onNavigate?: () => void }) {
  const { t, pick } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const seq = useRef(0)

  const trimmed = query.trim()
  const tooShort = trimmed.length > 0 && trimmed.length < 2

  useEffect(() => {
    if (trimmed.length < 2) {
      seq.current += 1
      setHits([])
      setLoading(false)
      return
    }
    const id = ++seq.current
    setLoading(true)
    const handle = window.setTimeout(() => {
      api
        .search(trimmed)
        .then((response) => {
          if (seq.current !== id) return
          setHits(response.hits)
          setActiveIndex(0)
        })
        .catch(() => {
          if (seq.current !== id) return
          setHits([])
        })
        .finally(() => {
          if (seq.current === id) setLoading(false)
        })
    }, 250)
    return () => window.clearTimeout(handle)
  }, [trimmed])

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const select = useCallback(
    (hit: SearchHit) => {
      const path = destination(hit)
      if (!path) return
      setOpen(false)
      setQuery('')
      setHits([])
      onNavigate?.()
      navigate(path)
    },
    [navigate, onNavigate],
  )

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, hits.length - 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
      return
    }
    if (event.key === 'Enter' && hits[activeIndex]) {
      event.preventDefault()
      select(hits[activeIndex])
    }
  }

  const showPanel = open && trimmed.length > 0

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg border px-2.5 transition',
          dark
            ? 'border-white/12 bg-white/[0.07] text-white focus-within:border-white/30 focus-within:bg-white/[0.12]'
            : 'border-line bg-white text-ink focus-within:border-ink/30',
        )}
      >
        <Search className={cn('size-4 shrink-0', dark ? 'text-white/40' : 'text-ink/40')} strokeWidth={1.9} />
        <input
          type="text"
          value={query}
          placeholder={t('Search lessons, modules and certifications')}
          aria-label={t('Search')}
          className={cn(
            'h-9 w-full bg-transparent text-[0.8rem] outline-none',
            dark ? 'text-white placeholder:text-white/35' : 'text-ink placeholder:text-ink/35',
          )}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {loading ? (
          <Loader2 className={cn('size-3.5 shrink-0 animate-spin', dark ? 'text-white/50' : 'text-ink/45')} />
        ) : (
          query && (
            <button
              type="button"
              aria-label={t('Clear search')}
              className={cn(
                'shrink-0 rounded p-0.5 transition',
                dark ? 'text-white/40 hover:text-white' : 'text-ink/40 hover:text-ink',
              )}
              onClick={() => {
                setQuery('')
                setHits([])
              }}
            >
              <X className="size-3.5" />
            </button>
          )
        )}
      </div>

      {showPanel && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-50 overflow-hidden rounded-xl border border-line bg-white shadow-[0_18px_40px_-18px_rgba(6,12,32,0.45)]">
          {tooShort ? (
            <p className="px-3 py-3 text-[0.72rem] text-ink/45">{t('Type at least 2 characters')}</p>
          ) : hits.length === 0 ? (
            <p className="px-3 py-3 text-[0.72rem] text-ink/45">
              {loading ? t('Searching…') : t('No matches found')}
            </p>
          ) : (
            <ul className="max-h-[22rem] overflow-y-auto py-1">
              {hits.map((hit, index) => {
                const meta = typeMeta[hit.type as keyof typeof typeMeta] ?? typeMeta.lesson
                const Icon = meta.icon
                const trail = [pick(hit.trackName, hit.trackNameZh), pick(hit.moduleTitle, hit.moduleTitleZh)]
                  .filter(Boolean)
                  .join(' · ')
                const snippet = pick(hit.snippet, hit.snippetZh)
                return (
                  <li key={`${hit.type}-${hit.lessonId ?? hit.moduleId}-${hit.certificationId ?? ''}-${index}`}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => select(hit)}
                      className={cn(
                        'flex w-full items-start gap-2.5 px-3 py-2 text-left transition',
                        index === activeIndex ? 'bg-brand/[0.08]' : 'hover:bg-slate-50',
                      )}
                    >
                      <Icon className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={1.9} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[0.8rem] font-semibold text-ink">
                            {pick(hit.title, hit.titleZh)}
                          </span>
                          <span className="shrink-0 rounded-full bg-ink/[0.06] px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-wide text-ink/50">
                            {t(meta.label)}
                          </span>
                        </div>
                        {trail && <div className="mt-0.5 truncate text-[0.62rem] text-ink/45">{trail}</div>}
                        {snippet && (
                          <p className="mt-1 line-clamp-2 text-[0.68rem] leading-snug text-ink/55">{snippet}</p>
                        )}
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
