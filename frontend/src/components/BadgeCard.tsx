import { Award, Sparkles } from 'lucide-react'
import type { BadgeDto } from '../lib/types'
import { cn, formatDate, statusLabel } from '../lib/ui'
import { useI18n } from '../i18n'

export function BadgeCard({ badge, compact = false }: { badge: BadgeDto; compact?: boolean }) {
  const { t, pick } = useI18n()
  const active = badge.status === 'ACTIVE'
  const superseded = badge.status === 'SUPERSEDED'

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[1.2rem] border transition-transform',
        active && 'border-gold/40 feature-panel',
        superseded && 'border-line bg-surface',
        !active && !superseded && 'border-line bg-paper-deep/60',
      )}
    >
      {active && (
        <>
          <div className="absolute -right-16 -top-20 size-52 rounded-full bg-gold/25 blur-2xl" />
          <div className="absolute -bottom-20 -left-10 size-44 rounded-full bg-brand/25 blur-2xl" />
          <div className="badge-shine pointer-events-none absolute inset-0 opacity-30" />
        </>
      )}
      <div className={cn('relative flex items-start gap-4', compact ? 'p-4' : 'p-5')}>
        <div
          className={cn(
            'relative flex shrink-0 items-center justify-center rounded-full',
            compact ? 'size-12' : 'size-14',
            active ? 'bg-gradient-to-br from-[#f7e7b9] to-[#c9a24a] text-[#5b3d06]' : 'bg-paper-deep text-muted',
          )}
        >
          <Award className={compact ? 'size-6' : 'size-7'} strokeWidth={1.8} />
          {active && <Sparkles className="absolute -right-1 -top-1 size-4 text-white/90" strokeWidth={1.6} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.14em]',
                active ? 'panel-chip panel-muted' : 'bg-surface text-muted',
              )}
            >
              v{badge.version}
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-[0.12em]',
                active && 'bg-[#f4dfa8] text-[#5b3d06]',
                superseded && 'bg-gold-soft text-gold',
                !active && !superseded && 'bg-rose-soft text-rose',
              )}
            >
              {t(statusLabel(badge.status))}
            </span>
          </div>
          <h3 className={cn('mt-2 font-semibold leading-tight', compact ? 'text-sm' : 'text-base')}>
            {pick(badge.certificationTitle, badge.certificationTitleZh)}
          </h3>
          <p className={cn('mt-0.5 text-xs', active ? 'panel-muted' : 'text-muted')}>
            {pick(badge.moduleTitle, badge.moduleTitleZh) ?? badge.certificationCode}
          </p>
          {!compact && (
            <div
              className={cn(
                'mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-[0.7rem]',
                active ? 'panel-line panel-muted' : 'border-line text-muted',
              )}
            >
              <div>
                <div className="uppercase tracking-[0.12em]">{t('Issued')}</div>
                <div className={cn('mt-0.5 font-semibold', active ? 'panel-ink' : 'text-ink')}>
                  {formatDate(badge.issuedAt)}
                </div>
              </div>
              <div>
                <div className="uppercase tracking-[0.12em]">{t('Expires')}</div>
                <div className={cn('mt-0.5 font-semibold', active ? 'panel-ink' : 'text-ink')}>
                  {formatDate(badge.expiresAt)}
                </div>
              </div>
            </div>
          )}
        </div>
        {!compact && (
          <div className="absolute bottom-4 right-5 text-right">
            <div className={cn('text-2xl font-semibold', active ? 'panel-ink' : 'text-ink')}>{badge.score}%</div>
            <div className={cn('text-[0.62rem] uppercase tracking-[0.14em]', active ? 'panel-faint' : 'text-muted')}>
              {t('score')}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
