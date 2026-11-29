import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import type { TrackCard } from '../lib/types'
import { ThemeProvider } from '../theme'
import { AppShell } from './AppShell'

const state = vi.hoisted(() => ({ role: 'LEARNER' as string }))
const tracksMock = vi.hoisted(() => vi.fn())

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      email: 'user@test.local',
      displayName: 'Test User',
      department: 'Risk',
      role: state.role,
    },
    ready: true,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}))

vi.mock('../lib/api', () => ({
  ApiError: class ApiError extends Error {},
  api: {
    tracks: { list: tracksMock },
    search: vi.fn(),
  },
}))

const tracks = [
  {
    id: 'track-1',
    code: 'business',
    name: 'Business & Markets',
    tagline: '',
    description: '',
    accent: 'gold',
    icon: 'briefcase',
    moduleCount: 2,
    lessonCount: 4,
    completedLessons: 0,
    progressPercent: 0,
  },
  {
    id: 'track-2',
    code: 'technology',
    name: 'Technology',
    tagline: '',
    description: '',
    accent: 'azure',
    icon: 'cpu',
    moduleCount: 2,
    lessonCount: 4,
    completedLessons: 0,
    progressPercent: 0,
  },
] as TrackCard[]

function renderShell() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/']}>
            <AppShell>
              <p>Content</p>
            </AppShell>
          </MemoryRouter>
        </ThemeProvider>
      </I18nProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  state.role = 'LEARNER'
  tracksMock.mockReset()
  tracksMock.mockResolvedValue(tracks)
  window.scrollTo = vi.fn()
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

describe('Feature: compact header navigation', () => {
  it('Given a learner, when the shell renders, then the main menu keeps only dashboard, paths and certifications', () => {
    renderShell()

    const mainNav = screen.getByRole('navigation')
    expect(within(mainNav).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(within(mainNav).getByRole('button', { name: 'Learning paths' })).toBeInTheDocument()
    expect(within(mainNav).getByRole('link', { name: 'Certifications' })).toBeInTheDocument()
    expect(within(mainNav).queryByRole('link', { name: 'My badges' })).not.toBeInTheDocument()
  })

  it('Given multiple paths, when the learner opens the paths menu, then all paths are listed and can be opened', async () => {
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: 'Learning paths' }))

    expect(await screen.findByRole('menuitem', { name: 'All learning paths' })).toHaveAttribute('href', '/learn')
    expect(screen.getByRole('menuitem', { name: 'Business & Markets' })).toHaveAttribute('href', '/learn/business')
    expect(screen.getByRole('menuitem', { name: 'Technology' })).toHaveAttribute('href', '/learn/technology')
  })

  it('Given a learner, when opening the account menu, then language, badges and sign out are available', async () => {
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: 'Open account menu' }))

    expect(screen.getByRole('group', { name: 'Switch language' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'My badges' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Studio' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Admin insights' })).not.toBeInTheDocument()
  })

  it('Given a publisher, when opening the account menu, then studio is available but admin insights is not', async () => {
    state.role = 'PUBLISHER'
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: 'Open account menu' }))

    expect(screen.getByRole('menuitem', { name: 'Studio' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Admin insights' })).not.toBeInTheDocument()
  })

  it('Given an administrator, when opening the account menu, then both studio and admin insights are available', async () => {
    state.role = 'ADMIN'
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: 'Open account menu' }))

    expect(screen.getByRole('menuitem', { name: 'Studio' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Admin insights' })).toBeInTheDocument()
  })
})

describe('Feature: whole-site language and theme switching', () => {
  it('Given a learner, when switching to Chinese, then the entire shell chrome is Chinese', async () => {
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: 'Open account menu' }))
    await user.click(screen.getByRole('button', { name: '中文' }))

    expect(screen.getByRole('button', { name: '打开账户菜单' })).toBeInTheDocument()
    const mainNav = screen.getByRole('navigation')
    expect(within(mainNav).getByRole('link', { name: '仪表盘' })).toBeInTheDocument()
    expect(within(mainNav).getByRole('button', { name: '学习路径' })).toBeInTheDocument()
    expect(within(mainNav).getByRole('link', { name: '认证' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: '我的徽章' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: '退出登录' })).toBeInTheDocument()
  })

  it('Given a learner, when switching the theme to dark, then the document theme and storage update', async () => {
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: 'Open account menu' }))
    const themeGroup = screen.getByRole('group', { name: 'Switch theme' })
    await user.click(within(themeGroup).getByRole('button', { name: 'Dark' }))

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('tkc.theme')).toBe('dark')
  })
})
