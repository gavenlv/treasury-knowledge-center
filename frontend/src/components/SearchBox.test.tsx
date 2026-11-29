import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import { api } from '../lib/api'
import type { SearchResponse } from '../lib/types'
import { SearchBox } from './SearchBox'

vi.mock('../lib/api', () => ({
  api: { search: vi.fn() },
}))

const search = vi.mocked(api.search)

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

function renderSearch() {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={['/']}>
        <SearchBox />
        <Routes>
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  )
}

function response(hits: SearchResponse['hits']): SearchResponse {
  return { query: 'q', hits }
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
})

describe('Feature: 全局搜索', () => {
  it('Scenario: 输入英文关键词后展示结果并跳转到课时', async () => {
    search.mockResolvedValue(
      response([
        {
          type: 'lesson',
          title: 'EVE and NII',
          titleZh: 'EVE 与 NII',
          lessonId: 'lesson-1',
          moduleId: 'module-1',
          moduleTitle: 'IRRBB',
          moduleTitleZh: 'IRRBB 模块',
          trackName: 'Business Knowledge',
          trackNameZh: '业务知识',
        },
      ]),
    )
    const user = userEvent.setup()
    renderSearch()

    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'EVE')

    expect(await screen.findByText('EVE and NII')).toBeInTheDocument()
    expect(search).toHaveBeenCalledWith('EVE')
    expect(screen.getByText('Business Knowledge · IRRBB')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /EVE and NII/ }))

    expect(screen.getByTestId('location')).toHaveTextContent('/lessons/lesson-1')
  })

  it('Scenario: 模块结果跳转到模块详情', async () => {
    search.mockResolvedValue(
      response([
        { type: 'module', title: 'IRRBB', moduleId: 'module-9', trackName: 'Business Knowledge' },
      ]),
    )
    const user = userEvent.setup()
    renderSearch()

    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'IRRB')
    await user.click(await screen.findByRole('button', { name: /IRRBB/ }))

    expect(screen.getByTestId('location')).toHaveTextContent('/modules/module-9')
  })

  it('Scenario: 关键词过短时只提示，不发起搜索', async () => {
    const user = userEvent.setup()
    renderSearch()

    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'a')

    expect(await screen.findByText('Type at least 2 characters')).toBeInTheDocument()
    expect(search).not.toHaveBeenCalled()
  })

  it('Scenario: 无匹配时显示提示', async () => {
    search.mockResolvedValue(response([]))
    const user = userEvent.setup()
    renderSearch()

    await user.type(screen.getByRole('textbox', { name: 'Search' }), 'zzz')

    expect(await screen.findByText('No matches found')).toBeInTheDocument()
  })

  it('Scenario: 中文界面展示中文标题并跳转到认证', async () => {
    window.localStorage.setItem('tkc.lang', 'zh')
    search.mockResolvedValue(
      response([
        {
          type: 'certification',
          title: 'ClickHouse Analytics',
          titleZh: 'ClickHouse 分析认证',
          certificationId: 'cert-1',
        },
      ]),
    )
    const user = userEvent.setup()
    renderSearch()

    await user.type(screen.getByRole('textbox', { name: '搜索' }), '分析')

    expect(await screen.findByText('ClickHouse 分析认证')).toBeInTheDocument()
    expect(screen.getByText('认证')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /ClickHouse 分析认证/ }))

    expect(screen.getByTestId('location')).toHaveTextContent('/certifications/cert-1')
  })
})
