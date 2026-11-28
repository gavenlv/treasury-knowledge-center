import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../lib/ui'

export type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'brand'

const tones: Record<Tone, string> = {
  success: 'chip-mint',
  warning: 'chip-gold',
  danger: 'chip-rose',
  neutral: 'chip',
  brand: 'chip-brand',
}

export function StateChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={cn('chip', tones[tone])}>{children}</span>
}

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
  className,
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: LucideIcon
  className?: string
}) {
  return (
    <div className={cn('rounded-2xl border border-line bg-surface p-4', className)}>
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        {Icon && <Icon className="size-4 text-muted" strokeWidth={1.7} />}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  action,
  description,
}: {
  eyebrow?: string
  title: string
  action?: ReactNode
  description?: string
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2 className="mt-1.5 text-xl font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export function InlineError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div className="rounded-xl border border-rose/20 bg-rose-soft px-4 py-3 text-sm font-medium text-rose">
      {message}
    </div>
  )
}
