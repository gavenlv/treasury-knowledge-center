import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { AppShell } from '../components/AppShell'
import { useI18n } from '../i18n'

function Splash() {
  const { t } = useI18n()
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <div className="flex items-center gap-3 text-sm font-semibold text-muted">
        <span className="size-2.5 animate-ping rounded-full bg-brand" />
        {t('Loading your learning space')}
      </div>
    </div>
  )
}

export function ProtectedRoute() {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <Splash />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}

export function AuthOnly() {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <Splash />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function AdminRoute() {
  const { user } = useAuth()
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />
  return <Outlet />
}

export function StudioRoute() {
  const { user } = useAuth()
  if (user?.role !== 'PUBLISHER' && user?.role !== 'ADMIN') return <Navigate to="/" replace />
  return <Outlet />
}
