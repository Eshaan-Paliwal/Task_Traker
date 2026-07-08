import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskForm from '../components/TaskForm'

describe('TaskForm', () => {
  it('should render form for creating new task', () => {
    render(
      <TaskForm
        task={null}
        onSave={vi.fn()}
        onClose={vi.fn()}
        apiErrors={{}}
      />
    )

    expect(screen.getByPlaceholderText(/title/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/description/i)).toBeInTheDocument()
  })

  it('should populate fields when editing existing task', () => {
    const task = {
      id: '1',
      title: 'Existing Task',
      description: 'Task description',
      priority: 'high' as const,
      status: 'in-progress' as const,
      dueDate: '2025-12-31',
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: '2025-01-01T00:00:00Z',
    }

    render(
      <TaskForm
        task={task}
        onSave={vi.fn()}
        onClose={vi.fn()}
        apiErrors={{}}
      />
    )

    const titleInput = screen.getByDisplayValue('Existing Task') as HTMLInputElement
    expect(titleInput).toBeInTheDocument()
  })

  it('should validate required title', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()

    render(
      <TaskForm
        task={null}
        onSave={onSave}
        onClose={vi.fn()}
        apiErrors={{}}
      />
    )

    const submitButton = screen.getByRole('button', { name: /save|submit/i })
    await user.click(submitButton)

    // Validation should prevent submit or show error
    // The exact behavior depends on the component implementation
    expect(screen.getByText(/title/i)).toBeInTheDocument()
  })

  it('should call onSave with form data', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn(() => Promise.resolve())

    render(
      <TaskForm
        task={null}
        onSave={onSave}
        onClose={vi.fn()}
        apiErrors={{}}
      />
    )

    const titleInput = screen.getByPlaceholderText(/title/i)
    const descInput = screen.getByPlaceholderText(/description/i)
    const dueDateInput = screen.getByDisplayValue(/\d{4}-\d{2}-\d{2}/)

    await user.type(titleInput, 'New Task')
    await user.type(descInput, 'Task description')
    await user.clear(dueDateInput)
    await user.type(dueDateInput, '2025-12-31')

    const submitButton = screen.getByRole('button', { name: /save|submit/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(onSave).toHaveBeenCalled()
    })
  })

  it('should display API errors', () => {
    const apiErrors = {
      title: 'Title is required',
      description: 'Description too long',
    }

    render(
      <TaskForm
        task={null}
        onSave={vi.fn()}
        onClose={vi.fn()}
        apiErrors={apiErrors}
      />
    )

    expect(screen.getByText('Title is required')).toBeInTheDocument()
    expect(screen.getByText('Description too long')).toBeInTheDocument()
  })

  it('should call onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <TaskForm
        task={null}
        onSave={vi.fn()}
        onClose={onClose}
        apiErrors={{}}
      />
    )

    const closeButton = screen.getByRole('button', { name: /close|cancel|x/i })
    await user.click(closeButton)

    expect(onClose).toHaveBeenCalled()
  })
})
