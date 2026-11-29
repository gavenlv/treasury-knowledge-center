import {
  Award,
  BadgeCheck,
  BookOpen,
  Boxes,
  BrainCircuit,
  ChartNoAxesCombined,
  Cloud,
  Code2,
  Cpu,
  Database,
  GitBranch,
  Landmark,
  Layers,
  Network,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
} from 'lucide-react'
import type { ComponentType } from 'react'

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function uiLocale(): string {
  if (typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('zh')) {
    return 'zh-CN'
  }
  return 'en-GB'
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat(uiLocale(), { day: '2-digit', month: 'short', year: 'numeric' }).format(
    new Date(value),
  )
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat(uiLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function daysUntil(value: string): number {
  const diff = new Date(value).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / 86_400_000))
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export interface Accent {
  main: string
  soft: string
  ink: string
  gradient: string
}

const accents: Record<string, Accent> = {
  gold: {
    main: 'var(--accent-gold-main)',
    soft: 'var(--accent-gold-soft)',
    ink: 'var(--accent-gold-ink)',
    gradient: 'var(--accent-gold-gradient)',
  },
  azure: {
    main: 'var(--accent-azure-main)',
    soft: 'var(--accent-azure-soft)',
    ink: 'var(--accent-azure-ink)',
    gradient: 'var(--accent-azure-gradient)',
  },
  mint: {
    main: 'var(--accent-mint-main)',
    soft: 'var(--accent-mint-soft)',
    ink: 'var(--accent-mint-ink)',
    gradient: 'var(--accent-mint-gradient)',
  },
}

export function accentOf(accent?: string | null): Accent {
  return accents[accent ?? ''] ?? accents.azure
}

const icons: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  landmark: Landmark,
  cpu: Cpu,
  'git-branch': GitBranch,
  database: Database,
  layers: Layers,
  boxes: Boxes,
  cloud: Cloud,
  server: Server,
  network: Network,
  workflow: Workflow,
  terminal: Terminal,
  code: Code2,
  book: BookOpen,
  shield: ShieldCheck,
  chart: ChartNoAxesCombined,
  brain: BrainCircuit,
  sparkles: Sparkles,
  award: Award,
  badge: BadgeCheck,
}

export function iconFor(name?: string | null): ComponentType<{ className?: string; strokeWidth?: number }> {
  return icons[name ?? ''] ?? Layers
}

export function levelLabel(level?: string | null): string | null {
  if (!level) return null
  switch (level.toUpperCase()) {
    case 'FOUNDATION':
      return 'Foundation'
    case 'INTERMEDIATE':
      return 'Intermediate'
    case 'ADVANCED':
      return 'Advanced'
    default:
      return level
  }
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'Active'
    case 'SUPERSEDED':
      return 'New version available'
    case 'EXPIRED':
      return 'Expired'
    case 'COMPLETED':
      return 'Completed'
    case 'IN_PROGRESS':
      return 'In progress'
    default:
      return 'Not started'
  }
}

export function certificationState(card: {
  userState: {
    passed: boolean
    expired: boolean
    superseded: boolean
    eligible: boolean
  }
}): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'brand' } {
  if (card.userState.passed) return { label: 'Certified', tone: 'success' }
  if (card.userState.expired) return { label: 'Expired — retake', tone: 'danger' }
  if (card.userState.superseded) return { label: 'New version available', tone: 'warning' }
  if (card.userState.eligible) return { label: 'Ready to take', tone: 'brand' }
  return { label: 'Locked', tone: 'neutral' }
}

export function initialsColor(name: string): string {
  const palette = ['#2a4bff', '#00997f', '#a97a22', '#8a4bd6', '#1f5fd6', '#c64048']
  const index = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return palette[index % palette.length]
}
