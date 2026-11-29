import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Award,
  BadgeCheck,
  ChevronDown,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PenSquare,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useI18n } from '../i18n'
import { api } from '../lib/api'
import { cn, initials } from '../lib/ui'
import { useTheme } from '../theme'
import { SearchBox } from './SearchBox'

const desktopLink =
  'inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.8rem] font-medium transition-colors'

function desktopLinkClass(isActive: boolean) {
  return cn(
    desktopLink,
    isActive
      ? 'bg-header-ink/10 text-header-ink'
      : 'text-header-ink/55 hover:bg-header-ink/[0.07] hover:text-header-ink',
  )
}

const compactLink = 'flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-[0.85rem] font-medium transition-colors'

function compactLinkClass(isActive: boolean) {
  return cn(
    compactLink,
    isActive
      ? 'bg-brand-soft text-brand-deep [&_svg]:text-brand'
      : 'text-header-ink/60 hover:bg-header-ink/[0.06] hover:text-header-ink',
  )
}

const menuLink =
  'flex items-center gap-2 rounded-lg px-3 py-2 text-[0.82rem] font-medium text-ink/80 transition-colors hover:bg-paper'

const segmentGroup =
  'inline-flex items-center rounded-lg border border-line bg-surface p-0.5 text-[0.62rem] font-semibold'

function segmentClass(active: boolean) {
  return cn(
    'rounded-md px-2 py-1 transition',
    active ? 'bg-brand-soft text-brand-deep' : 'text-ink/45 hover:text-ink',
  )
}

function LanguageToggle() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('Switch language')} className={segmentGroup}>
      <button type="button" onClick={() => setLang('en')} className={segmentClass(lang === 'en')}>
        EN
      </button>
      <button type="button" onClick={() => setLang('zh')} className={segmentClass(lang === 'zh')}>
        中文
      </button>
    </div>
  )
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { t } = useI18n()
  return (
    <div role="group" aria-label={t('Switch theme')} className={segmentGroup}>
      <button type="button" onClick={() => setTheme('light')} className={segmentClass(theme === 'light')}>
        <Sun className="mr-1 inline size-3" strokeWidth={2} />
        {t('Light')}
      </button>
      <button type="button" onClick={() => setTheme('dark')} className={segmentClass(theme === 'dark')}>
        <Moon className="mr-1 inline size-3" strokeWidth={2} />
        {t('Dark')}
      </button>
    </div>
  )
}

function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return { open, setOpen, ref }
}

function LearningPathsMenu() {
  const { t } = useI18n()
  const location = useLocation()
  const { open, setOpen, ref } = usePopover()
  const tracks = useQuery({ queryKey: ['tracks'], queryFn: api.tracks.list })
  const active = location.pathname.startsWith('/learn')

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={desktopLinkClass(active)}
      >
        <GraduationCap className="size-[1.05rem]" strokeWidth={1.8} />
        {t('Learning paths')}
        <ChevronDown className={cn('size-3.5 text-header-ink/40 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-line bg-surface p-1.5 shadow-xl"
        >
          <Link role="menuitem" to="/learn" className={menuLink}>
            <LayoutDashboard className="size-4 text-brand" strokeWidth={1.8} />
            {t('All learning paths')}
          </Link>
          <div className="my-1 border-t border-line" />
          {tracks.isLoading && <div className="px-3 py-2 text-xs text-muted">{t('Loading…')}</div>}
          {tracks.data?.map((track) => (
            <Link key={track.id} role="menuitem" to={`/learn/${track.code}`} className={menuLink}>
              <span className="size-1.5 shrink-0 rounded-full bg-brand" />
              <span className="truncate">{track.name}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function ProfileMenu() {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const { open, setOpen, ref } = usePopover()

  if (!user) return null

  const canPublish = user.role === 'PUBLISHER' || user.role === 'ADMIN'
  const isAdmin = user.role === 'ADMIN'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={t('Open account menu')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex items-center gap-2 rounded-lg p-1 transition-colors',
          open ? 'bg-header-ink/10' : 'hover:bg-header-ink/[0.07]',
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-header-ink/10 text-[0.68rem] font-bold text-header-ink">
          {initials(user.displayName)}
        </span>
        <span className="hidden max-w-[8rem] truncate text-[0.76rem] font-semibold text-header-ink/80 md:block">
          {user.displayName}
        </span>
        <ChevronDown className={cn('size-3.5 text-header-ink/40 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-line bg-surface p-1.5 shadow-xl"
        >
          <div className="px-3 py-2">
            <div className="truncate text-sm font-semibold text-ink">{user.displayName}</div>
            <div className="truncate text-xs text-muted">
              {user.team ? `${user.team} · ${user.department}` : user.department}
            </div>
            <div className="mt-0.5 truncate text-[0.7rem] text-muted/70">{user.email}</div>
          </div>
          <div className="my-1 border-t border-line" />
          <div className="flex items-center justify-between gap-2 px-3 py-1.5">
            <span className="text-[0.78rem] font-medium text-ink/80">{t('Language')}</span>
            <LanguageToggle />
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-1.5">
            <span className="text-[0.78rem] font-medium text-ink/80">{t('Theme')}</span>
            <ThemeToggle />
          </div>
          <Link role="menuitem" to="/badges" className={menuLink}>
            <Award className="size-4 text-brand" strokeWidth={1.8} />
            {t('My badges')}
          </Link>
          {canPublish && (
            <Link role="menuitem" to="/studio" className={menuLink}>
              <PenSquare className="size-4 text-brand" strokeWidth={1.8} />
              {t('Studio')}
            </Link>
          )}
          {isAdmin && (
            <Link role="menuitem" to="/admin" className={menuLink}>
              <ShieldCheck className="size-4 text-brand" strokeWidth={1.8} />
              {t('Admin insights')}
            </Link>
          )}
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              logout()
              navigate('/login')
            }}
            className={cn(menuLink, 'w-full text-left')}
          >
            <LogOut className="size-4" strokeWidth={1.8} />
            {t('Sign out')}
          </button>
        </div>
      )}
    </div>
  )
}

function MobileNav({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const tracks = useQuery({ queryKey: ['tracks'], queryFn: api.tracks.list })
  const canPublish = user?.role === 'PUBLISHER' || user?.role === 'ADMIN'
  const isAdmin = user?.role === 'ADMIN'

  return (
    <>
      <NavLink to="/" end onClick={onNavigate} className={({ isActive }) => compactLinkClass(isActive)}>
        <LayoutDashboard className="size-[1.05rem]" strokeWidth={1.8} />
        {t('Dashboard')}
      </NavLink>
      <NavLink to="/learn" onClick={onNavigate} className={({ isActive }) => compactLinkClass(isActive)}>
        <GraduationCap className="size-[1.05rem]" strokeWidth={1.8} />
        {t('Learning paths')}
      </NavLink>
      <div className="ml-5 flex flex-col gap-0.5 border-l border-header-ink/10 pl-3">
        <NavLink
          to="/learn"
          end
          onClick={onNavigate}
          className="rounded-lg px-2 py-1.5 text-[0.78rem] font-medium text-header-ink/45 transition-colors hover:bg-header-ink/[0.06] hover:text-header-ink"
        >
          {t('All learning paths')}
        </NavLink>
        {tracks.data?.map((track) => (
          <NavLink
            key={track.id}
            to={`/learn/${track.code}`}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'truncate rounded-lg px-2 py-1.5 text-[0.78rem] font-medium transition-colors',
                isActive ? 'text-header-ink' : 'text-header-ink/45 hover:bg-header-ink/[0.06] hover:text-header-ink',
              )
            }
          >
            {track.name}
          </NavLink>
        ))}
      </div>
      <NavLink
        to="/certifications"
        onClick={onNavigate}
        className={({ isActive }) => compactLinkClass(isActive)}
      >
        <BadgeCheck className="size-[1.05rem]" strokeWidth={1.8} />
        {t('Certifications')}
      </NavLink>
      <NavLink to="/badges" onClick={onNavigate} className={({ isActive }) => compactLinkClass(isActive)}>
        <Award className="size-[1.05rem]" strokeWidth={1.8} />
        {t('My badges')}
      </NavLink>
      {canPublish && (
        <NavLink to="/studio" onClick={onNavigate} className={({ isActive }) => compactLinkClass(isActive)}>
          <PenSquare className="size-[1.05rem]" strokeWidth={1.8} />
          {t('Studio')}
        </NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin" onClick={onNavigate} className={({ isActive }) => compactLinkClass(isActive)}>
          <ShieldCheck className="size-[1.05rem]" strokeWidth={1.8} />
          {t('Admin insights')}
        </NavLink>
      )}
    </>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-header">
        <div className="relative mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-[#00b598] text-[0.75rem] font-extrabold text-white shadow-lg shadow-brand/30">
              TK
            </div>
            <div className="hidden sm:block">
              <div className="text-[0.88rem] font-semibold leading-tight text-header-ink">{t('Treasury')}</div>
              <div className="text-[0.55rem] uppercase leading-tight tracking-[0.22em] text-header-ink/45">
                {t('Knowledge Center')}
              </div>
            </div>
          </NavLink>

          <nav className="ml-4 hidden items-center gap-1 xl:flex">
            <NavLink to="/" end className={({ isActive }) => desktopLinkClass(isActive)}>
              <LayoutDashboard className="size-[1.05rem]" strokeWidth={1.8} />
              {t('Dashboard')}
            </NavLink>
            <LearningPathsMenu />
            <NavLink to="/certifications" className={({ isActive }) => desktopLinkClass(isActive)}>
              <BadgeCheck className="size-[1.05rem]" strokeWidth={1.8} />
              {t('Certifications')}
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden w-52 md:block xl:w-64">
              <SearchBox />
            </div>
            <ProfileMenu />
            <button
              type="button"
              aria-label={mobileOpen ? t('Close navigation') : t('Open navigation')}
              className="rounded-lg border border-line p-2 text-header-ink/70 xl:hidden"
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="relative border-t border-line px-4 pb-4 pt-3 sm:px-6 xl:hidden">
            <div className="mb-3">
              <SearchBox onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="flex flex-col gap-1">
              <MobileNav onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}
      </header>

      <main>
        <div className="mx-auto max-w-[1280px] px-4 pb-16 pt-6 sm:px-7 lg:px-10 lg:pt-9">{children}</div>
      </main>
    </div>
  )
}
