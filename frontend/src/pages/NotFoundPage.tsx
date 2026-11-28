import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useI18n } from '../i18n'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-paper-deep text-muted">
          <Compass className="size-5" strokeWidth={1.8} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{t('Page not found')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {t('The page you are looking for has moved, been retired, or never existed.')}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/" className="btn btn-primary">
            {t('Back to dashboard')}
          </Link>
          <Link to="/learn" className="btn btn-ghost">
            {t('Learning paths')}
          </Link>
        </div>
      </div>
    </div>
  )
}
