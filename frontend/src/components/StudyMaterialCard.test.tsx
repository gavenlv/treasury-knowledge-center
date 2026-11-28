import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { I18nProvider } from '../i18n'
import { StudyMaterialCard } from './StudyMaterialCard'

function renderCard(source?: Parameters<typeof StudyMaterialCard>[0]['source']) {
  return render(
    <I18nProvider>
      <MemoryRouter>
        <StudyMaterialCard source={source} />
      </MemoryRouter>
    </I18nProvider>,
  )
}

describe('StudyMaterialCard', () => {
  it('links a question back to its source lesson', () => {
    renderCard({
      lessonId: 'lesson-1',
      lessonTitle: 'Why IRRBB matters',
      lessonTitleZh: '为什么 IRRBB 重要',
      moduleTitle: 'IRRBB',
      moduleTitleZh: 'IRRBB 模块',
    })

    expect(screen.getByText('Why IRRBB matters')).toBeInTheDocument()
    expect(screen.getByText('IRRBB')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open lesson/i })).toHaveAttribute('href', '/lessons/lesson-1')
  })

  it('falls back to the module when no lesson is linked', () => {
    renderCard({ moduleId: 'module-1', moduleTitle: 'IRRBB', moduleTitleZh: 'IRRBB 模块' })

    expect(screen.getByText('IRRBB')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open module/i })).toHaveAttribute('href', '/modules/module-1')
  })

  it('renders nothing when there is no learning source', () => {
    const { container } = renderCard(null)

    expect(container).toBeEmptyDOMElement()
  })
})
