import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Award,
  BadgeCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n'
import { cn, initials } from '../lib/ui'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/learn', label: 'Learning paths', icon: GraduationCap, end: false },
  { to: '/certifications', label: 'Certifications', icon: BadgeCheck, end: false },
  { to: '/badges', label: 'My badges', icon: Award, end: false },
]

function LanguageToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useI18n()
  return (
    <div
      role="group"
      aria-label={t('Switch language')}
      className={cn(
        'inline-flex items-center rounded-lg p-0.5 text-[0.62rem] font-semibold',
        dark ? 'border border-white/10 bg-white/[0.04]' : 'border border-line bg-white',
      )}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={cn(
          'rounded-md px-2 py-1 transition',
          lang === 'en'
            ? dark
              ? 'bg-white/15 text-white'
              : 'bg-ink text-white'
            : dark
              ? 'text-white/45 hover:text-white/80'
              : 'text-ink/45 hover:text-ink',
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('zh')}
        className={cn(
          'rounded-md px-2 py-1 transition',
          lang === 'zh'
            ? dark
              ? 'bg-white/15 text-white'
              : 'bg-ink text-white'
            : dark
              ? 'text-white/45 hover:text-white/80'
              : 'text-ink/45 hover:text-ink',
        )}
      >
        中文
      </button>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    setMobileOpen(false)
  }, [location.pathname])

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6">
        <NavLink to="/" className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-brand to-[#00b598] text-[0.8rem] font-extrabold text-white shadow-lg shadow-brand/30">
            TK
          </div>
          <div>
            <div className="text-[0.92rem] font-semibold leading-tight text-white">Treasury</div>
            <div className="text-[0.58rem] uppercase leading-tight tracking-[0.22em] text-white/40">
              {t('Knowledge Center')}
            </div>
          </div>
        </NavLink>
      </div>

      <div className="px-5">
        <div className="text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-white/30">{t('Learn')}</div>
        <nav className="mt-2 flex flex-col gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn('sidebar-link', isActive && 'active')}
            >
              <item.icon className="size-[1.05rem]" strokeWidth={1.8} />
              {t(item.label)}
            </NavLink>
          ))}
        </nav>
      </div>

      {user?.role === 'ADMIN' && (
        <div className="mt-6 px-5">
          <div className="text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-white/30">{t('Organisation')}</div>
          <nav className="mt-2 flex flex-col gap-1">
            <NavLink
              to="/admin"
              className={({ isActive }) => cn('sidebar-link', isActive && 'active')}
            >
              <ShieldCheck className="size-[1.05rem]" strokeWidth={1.8} />
              {t('Admin insights')}
            </NavLink>
          </nav>
        </div>
      )}

      <div className="mt-auto px-5 pb-5">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] p-4">
          <div className="absolute -right-8 -top-10 size-24 rounded-full bg-mint/30 blur-2xl" />
          <Sparkles className="size-4 text-[#f4d797]" strokeWidth={1.7} />
          <p className="relative mt-2 text-[0.8rem] font-medium leading-snug text-white/85">
            {t('One module a week compounds into a certified team.')}
          </p>
          <p className="relative mt-1.5 text-[0.68rem] text-white/40">{t('Learn · practise · prove it')}</p>
        </div>

        <div className="mt-4 flex justify-center">
          <LanguageToggle dark />
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl px-2 py-2">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[0.72rem] font-bold text-white">
            {initials(user?.displayName ?? '')}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[0.78rem] font-semibold text-white">{user?.displayName}</div>
            <div className="truncate text-[0.62rem] text-white/40">
              {user?.team ? `${user.team} · ${user?.department}` : user?.department}
            </div>
          </div>
          <button
            type="button"
            aria-label={t('Sign out')}
            className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
            onClick={() => {
              logout()
              navigate('/login')
            }}
          >
            <LogOut className="size-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] bg-ink lg:block">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_280px_at_-20%_-10%,rgba(42,75,255,0.28),transparent_60%)]" />
        <div className="relative h-full">{sidebar}</div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/80 bg-paper/85 px-4 py-3 backdrop-blur-lg lg:hidden">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-ink text-[0.65rem] font-extrabold text-white">
            TK
          </div>
          <span className="text-sm font-semibold">{t('Treasury Knowledge Center')}</span>
        </NavLink>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <button
            type="button"
            aria-label={t('Open navigation')}
            className="rounded-lg border border-line bg-white p-2"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-4" />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] bg-ink shadow-2xl">
            <button
              type="button"
              aria-label={t('Close navigation')}
              className="absolute right-3 top-4 rounded-lg p-2 text-white/60"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-4" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="lg:pl-[268px]">
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-7 lg:px-10 lg:pt-9">{children}</div>
      </main>
    </div>
  )
}
