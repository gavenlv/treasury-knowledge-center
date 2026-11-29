import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-night/55 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-rise relative w-full max-w-lg rounded-[1.4rem] border border-line bg-surface p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <button
            type="button"
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted transition hover:bg-paper-deep"
            onClick={onClose}
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-3 text-sm text-muted">{children}</div>
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}
