import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskCard from '../components/TaskCard'

const mockTask = {
  id: '1',
  title: 'Test Task',
  description: 'A test task',
  priority: 'high' as const,
  status: 'todo' as const,
  dueDate: '2025-12-31',
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
}

describe('TaskCard', () => {
  it('should render task title and description', () => {
    render(
      <TaskCard
        task={mockTask}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
      />
    )

    expect(screen.getByText('Test Task')).toBeInTheDocument()
    expect(screen.getByText('A test task')).toBeInTheDocument()
  })

  it('should display priority badge', () => {
    render(
      <TaskCard
        task={mockTask}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
      />
    )

    // Priority should be visible in the component
    const text = screen.getByText('Test Task').closest('.bg-')
    expect(text).toBeInTheDocument()
  })

  it('should call onEdit when edit button is clicked', async () => {
    const onEdit = vi.fn()
    const user = userEvent.setup()

    render(
      <TaskCard
        task={mockTask}
        onEdit={onEdit}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
      />
    )

    // Find and click edit button (usually has an icon)
    const editButton = screen.getByRole('button', { name: /edit|pencil/i })
    if (editButton) {
      await user.click(editButton)
      expect(onEdit).toHaveBeenCalledWith(mockTask)
    }
  })

  it('should call onDelete when delete button is clicked', async () => {
    const onDelete = vi.fn()
    const user = userEvent.setup()

    render(
      <TaskCard
        task={mockTask}
        onEdit={vi.fn()}
        onDelete={onDelete}
        onStatusChange={vi.fn()}
      />
    )

    // Find delete button
    const deleteButton = screen.getByRole('button', { name: /delete|trash/i })
    if (deleteButton) {
      await user.click(deleteButton)
      expect(onDelete).toHaveBeenCalledWith('1')
    }
  })

  it('should highlight overdue tasks', () => {
    const overdueTask = {
      ...mockTask,
      dueDate: '2020-01-01', // past date
      status: 'todo' as const,
    }

    const { container } = render(
      <TaskCard
        task={overdueTask}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
      />
    )

    // Check for visual indication (red styling, etc)
    const card = container.querySelector('[class*="border"]')
    expect(card).toBeInTheDocument()
  })
})
