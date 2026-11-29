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
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n'
import { cn, initials } from '../lib/ui'
import { SearchBox } from './SearchBox'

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

function NavItems({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
  const { t } = useI18n()
  const { user } = useAuth()
  return (
    <>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              compact
                ? 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.85rem] font-medium transition-colors'
                : 'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[0.8rem] font-medium transition-colors',
              isActive
                ? compact
                  ? 'bg-white text-ink shadow-[0_10px_20px_-16px_rgba(0,0,0,0.8)] [&_svg]:text-brand'
                  : 'bg-white/12 text-white'
                : compact
                  ? 'text-white/60 hover:bg-white/[0.06] hover:text-white'
                  : 'text-white/55 hover:bg-white/[0.07] hover:text-white',
            )
          }
        >
          <item.icon className="size-[1.05rem]" strokeWidth={1.8} />
          {t(item.label)}
        </NavLink>
      ))}
      {user?.role === 'ADMIN' && (
        <NavLink
          to="/admin"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              compact
                ? 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.85rem] font-medium transition-colors'
                : 'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[0.8rem] font-medium transition-colors',
              isActive
                ? compact
                  ? 'bg-white text-ink shadow-[0_10px_20px_-16px_rgba(0,0,0,0.8)] [&_svg]:text-brand'
                  : 'bg-white/12 text-white'
                : compact
                  ? 'text-white/60 hover:bg-white/[0.06] hover:text-white'
                  : 'text-white/55 hover:bg-white/[0.07] hover:text-white',
            )
          }
        >
          <ShieldCheck className="size-[1.05rem]" strokeWidth={1.8} />
          {t('Admin insights')}
        </NavLink>
      )}
    </>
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

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-ink">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_240px_at_8%_-40%,rgba(42,75,255,0.32),transparent_62%)]" />
        <div className="relative mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-[#00b598] text-[0.75rem] font-extrabold text-white shadow-lg shadow-brand/30">
              TK
            </div>
            <div className="hidden sm:block">
              <div className="text-[0.88rem] font-semibold leading-tight text-white">Treasury</div>
              <div className="text-[0.55rem] uppercase leading-tight tracking-[0.22em] text-white/40">
                {t('Knowledge Center')}
              </div>
            </div>
          </NavLink>

          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            <NavItems />
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:gap-3">
            <div className="hidden w-52 md:block lg:w-64">
              <SearchBox />
            </div>
            <LanguageToggle dark />
            {user && (
              <div className="hidden items-center gap-2.5 border-l border-white/10 pl-3 md:flex">
                <div className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[0.68rem] font-bold text-white">
                  {initials(user.displayName)}
                </div>
                <div className="min-w-0">
                  <div className="max-w-[9rem] truncate text-[0.76rem] font-semibold leading-tight text-white">
                    {user.displayName}
                  </div>
                  <div className="max-w-[9rem] truncate text-[0.6rem] leading-tight text-white/40">
                    {user.team ? `${user.team} · ${user.department}` : user.department}
                  </div>
                </div>
              </div>
            )}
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
            <button
              type="button"
              aria-label={mobileOpen ? t('Close navigation') : t('Open navigation')}
              className="rounded-lg border border-white/15 p-2 text-white/70 lg:hidden"
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="relative border-t border-white/10 px-4 pb-4 pt-3 sm:px-6 lg:hidden">
            <div className="mb-3">
              <SearchBox onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="flex flex-col gap-1">
              <NavItems compact onNavigate={() => setMobileOpen(false)} />
            </div>
            {user && (
              <div className="mt-3 flex items-center gap-2.5 border-t border-white/10 pt-3">
                <div className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[0.68rem] font-bold text-white">
                  {initials(user.displayName)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[0.78rem] font-semibold text-white">{user.displayName}</div>
                  <div className="truncate text-[0.62rem] text-white/40">
                    {user.team ? `${user.team} · ${user.department}` : user.department}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <main>
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-7 lg:px-10 lg:pt-9">{children}</div>
      </main>
    </div>
  )
}
