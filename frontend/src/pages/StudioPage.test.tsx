import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import type { StudioContent, StudioLesson } from '../lib/types'
import { StudioPage } from './StudioPage'

const studio = vi.hoisted(() => ({
  content: vi.fn(),
  updateLesson: vi.fn(),
  updateTrack: vi.fn(),
  updateModule: vi.fn(),
  updateCertification: vi.fn(),
  setStatus: vi.fn(),
  practiceQuestions: vi.fn(),
  createPracticeQuestion: vi.fn(),
  updateQuestion: vi.fn(),
  examQuestions: vi.fn(),
  createExamQuestion: vi.fn(),
}))

vi.mock('../lib/api', () => ({
  ApiError: class ApiError extends Error {},
  api: { studio },
}))

const draftLesson: StudioLesson = {
  id: 'lesson-1',
  title: 'Lesson one',
  contentMd: 'Body copy',
  level: 'Foundation',
  estimatedMinutes: 10,
  sortOrder: 1,
  status: 'DRAFT',
  keyTakeaways: [],
}

const content: StudioContent = {
  tracks: [
    {
      id: 'track-1',
      code: 'TRK',
      name: 'Treasury basics',
      sortOrder: 1,
      status: 'ACTIVE',
      modules: [
        {
          id: 'module-1',
          code: 'MOD',
          title: 'Module one',
          level: 'Foundation',
          estimatedMinutes: 30,
          sortOrder: 1,
          status: 'ACTIVE',
          lessons: [draftLesson],
        },
      ],
    },
  ],
  certifications: [],
}

function renderStudio() {
  return render(
    <I18nProvider>
      <StudioPage />
    </I18nProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  studio.content.mockResolvedValue(content)
  studio.practiceQuestions.mockResolvedValue([])
  studio.examQuestions.mockResolvedValue([])
})

describe('Feature: publisher studio', () => {
  it('Given a draft lesson, when a publisher opens the studio, then the draft status is visible in the tree', async () => {
    renderStudio()

    expect(await screen.findByText('Lesson one')).toBeInTheDocument()
    expect(screen.getByText('Draft')).toBeInTheDocument()
  })

  it('Given a draft lesson, when a publisher clicks publish, then the lesson is moved to active', async () => {
    const user = userEvent.setup()
    studio.setStatus.mockResolvedValue({ id: 'lesson-1', resource: 'lessons', status: 'ACTIVE' })
    renderStudio()

    await user.click(await screen.findByRole('button', { name: /lesson one/i }))
    await user.click(screen.getByRole('button', { name: 'Publish' }))

    await waitFor(() =>
      expect(studio.setStatus).toHaveBeenCalledWith('lessons', 'lesson-1', 'ACTIVE'),
    )
  })

  it('Given a lesson, when a publisher edits the title and saves, then the new title is sent to the API', async () => {
    const user = userEvent.setup()
    studio.updateLesson.mockResolvedValue(draftLesson)
    renderStudio()

    await user.click(await screen.findByRole('button', { name: /lesson one/i }))
    const title = screen.getByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Updated lesson')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(studio.updateLesson).toHaveBeenCalledWith(
        'lesson-1',
        expect.objectContaining({ title: 'Updated lesson' }),
      ),
    )
  })

  it('Given a lesson, when a publisher adds a practice question, then the new question is created for that lesson', async () => {
    const user = userEvent.setup()
    studio.createPracticeQuestion.mockResolvedValue({
      id: 'question-1',
      prompt: 'Why does IRRBB matter?',
      options: [{ id: 'A', text: 'Yes' }],
      correctOptions: ['A'],
      difficulty: 'INTERMEDIATE',
      sortOrder: 1,
    })
    renderStudio()

    await user.click(await screen.findByRole('button', { name: /lesson one/i }))
    await user.click(screen.getByRole('button', { name: 'Add question' }))
    await user.type(screen.getByLabelText('Prompt'), 'Why does IRRBB matter?')
    await user.type(screen.getAllByPlaceholderText('Option')[0], 'Yes')
    await user.click(screen.getByRole('checkbox', { name: 'Correct A' }))
    const saveButtons = screen.getAllByRole('button', { name: 'Save' })
    await user.click(saveButtons[saveButtons.length - 1])

    await waitFor(() =>
      expect(studio.createPracticeQuestion).toHaveBeenCalledWith(
        'lesson-1',
        expect.objectContaining({
          prompt: 'Why does IRRBB matter?',
          correctOptions: ['A'],
        }),
      ),
    )
  })
})
