import { iconFor } from '../lib/ui'

export function TrackGlyph({
  icon,
  accent,
  size = 'md',
}: {
  icon?: string | null
  accent?: string | null
  size?: 'sm' | 'md' | 'lg'
}) {
  const Icon = iconFor(icon)
  const styles = {
    sm: { wrap: 'size-9 rounded-xl', icon: 'size-4' },
    md: { wrap: 'size-11 rounded-2xl', icon: 'size-5' },
    lg: { wrap: 'size-14 rounded-[1.1rem]', icon: 'size-7' },
  }[size]

  const colors: Record<string, string> = {
    gold: 'bg-gold-soft text-gold',
    azure: 'bg-azure-soft text-azure',
    mint: 'bg-mint-soft text-mint',
  }

  return (
    <div className={`flex items-center justify-center ${styles.wrap} ${colors[accent ?? ''] ?? colors.azure}`}>
      <Icon className={styles.icon} strokeWidth={1.8} />
    </div>
  )
}
