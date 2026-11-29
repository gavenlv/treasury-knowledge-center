import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Award, BadgeCheck, RotateCcw, ShieldAlert } from 'lucide-react'
import { api } from '../lib/api'
import { cn } from '../lib/ui'
import { BadgeCard } from '../components/BadgeCard'
import { EmptyState } from '../components/Ui'
import { useI18n } from '../i18n'

type Filter = 'all' | 'ACTIVE' | 'SUPERSEDED' | 'EXPIRED'

const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'SUPERSEDED', label: 'Superseded' },
  { key: 'EXPIRED', label: 'Expired' },
]

export function BadgesPage() {
  const { t } = useI18n()
  const badges = useQuery({ queryKey: ['badges'], queryFn: api.badges })
  const [filter, setFilter] = useState<Filter>('all')

  if (badges.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-24" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="skeleton h-48" />
          <div className="skeleton h-48" />
        </div>
      </div>
    )
  }

  if (badges.isError || !badges.data) {
    return <EmptyState title={t('Could not load badges')} description={t('Please refresh the page to try again.')} />
  }

  const all = badges.data
  const counts = {
    ACTIVE: all.filter((badge) => badge.status === 'ACTIVE').length,
    SUPERSEDED: all.filter((badge) => badge.status === 'SUPERSEDED').length,
    EXPIRED: all.filter((badge) => badge.status === 'EXPIRED').length,
  }
  const visible = filter === 'all' ? all : all.filter((badge) => badge.status === filter)

  return (
    <div className="space-y-7">
      <header>
        <div className="eyebrow">{t('Your credentials')}</div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.4rem]">{t('My badges')}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          {t('Every badge is pinned to the certification version you passed. When a newer version is published, the old badge is marked superseded and expires at the end of its validity window.')}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Active', value: counts.ACTIVE, hint: 'Currently valid', icon: BadgeCheck, tone: 'text-mint' },
          { label: 'Superseded', value: counts.SUPERSEDED, hint: 'New version available', icon: ShieldAlert, tone: 'text-gold' },
          { label: 'Expired', value: counts.EXPIRED, hint: 'Retake required', icon: RotateCcw, tone: 'text-rose' },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-4">
            <div className="grid size-10 place-items-center rounded-2xl bg-paper-deep">
              <stat.icon className={cn('size-4', stat.tone)} strokeWidth={1.8} />
            </div>
            <div>
              <div className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted">{t(stat.label)}</div>
              <div className="mt-0.5 text-xl font-semibold">{stat.value}</div>
            </div>
            <div className="ml-auto text-right text-[0.65rem] text-muted">{t(stat.hint)}</div>
          </div>
        ))}
      </div>

      {all.length === 0 ? (
        <EmptyState
          title={t('No badges yet')}
          description={t('Pass a certification exam to earn your first badge. Complete the linked module to unlock each exam.')}
          action={
            <Link to="/certifications" className="btn btn-primary">
              <Award className="size-4" /> {t('Browse certifications')}
            </Link>
          }
        />
      ) : (
        <>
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
            <EmptyState title={t('Nothing here')} description={t('No badges match this filter right now.')} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map((badge) => (
                <BadgeCard key={badge.id} badge={badge} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
