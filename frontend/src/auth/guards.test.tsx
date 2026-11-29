import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import { StudioRoute } from './guards'

const state = vi.hoisted(() => ({ role: null as string | null }))

vi.mock('./AuthContext', () => ({
  useAuth: () => ({
    user: state.role
      ? {
          id: 'user-1',
          email: 'user@test.local',
          displayName: 'Test User',
          department: 'Risk',
          role: state.role,
        }
      : null,
    ready: true,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}))

function renderStudio() {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={['/studio']}>
        <Routes>
          <Route path="/" element={<p>Home</p>} />
          <Route element={<StudioRoute />}>
            <Route path="/studio" element={<p>Studio workspace</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  )
}

beforeEach(() => {
  state.role = null
})

describe('Feature: studio access control', () => {
  it('Given a learner, when they open the studio, then they are redirected to the dashboard', async () => {
    state.role = 'LEARNER'
    renderStudio()

    expect(await screen.findByText('Home')).toBeInTheDocument()
    expect(screen.queryByText('Studio workspace')).not.toBeInTheDocument()
  })

  it('Given a publisher, when they open the studio, then the workspace is rendered', async () => {
    state.role = 'PUBLISHER'
    renderStudio()

    expect(await screen.findByText('Studio workspace')).toBeInTheDocument()
  })

  it('Given an administrator, when they open the studio, then the workspace is rendered', async () => {
    state.role = 'ADMIN'
    renderStudio()

    expect(await screen.findByText('Studio workspace')).toBeInTheDocument()
  })
})
