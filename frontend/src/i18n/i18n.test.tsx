import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { I18nProvider, useI18n } from './index'

function Probe() {
  const { lang, t, pick, toggleLang } = useI18n()
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="translated">{t('Learn')}</span>
      <span data-testid="picked">{pick('Hello', '你好')}</span>
      <button type="button" onClick={toggleLang}>
        toggle
      </button>
    </div>
  )
}

describe('I18nProvider', () => {
  it('defaults to English', () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )

    expect(screen.getByTestId('lang')).toHaveTextContent('en')
    expect(screen.getByTestId('translated')).toHaveTextContent('Learn')
    expect(screen.getByTestId('picked')).toHaveTextContent('Hello')
  })

  it('switches to Chinese and persists the choice', () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))

    expect(screen.getByTestId('lang')).toHaveTextContent('zh')
    expect(screen.getByTestId('translated')).toHaveTextContent('学习')
    expect(screen.getByTestId('picked')).toHaveTextContent('你好')
    expect(window.localStorage.getItem('tkc.lang')).toBe('zh')
  })

})
