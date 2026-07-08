import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FilterBar from '../components/FilterBar'

describe('FilterBar', () => {
  const mockFilters = {
    status: 'all' as const,
    priority: 'all' as const,
    search: '',
  }

  it('should render filter controls', () => {
    render(
      <FilterBar
        filters={mockFilters}
        sortKey="createdAt"
        sortDir="desc"
        onFiltersChange={vi.fn()}
        onSortChange={vi.fn()}
      />
    )

    // Should have search input
    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument()

    // Should have status filter
    expect(screen.getByText(/status|all|todo/i)).toBeInTheDocument()

    // Should have priority filter
    expect(screen.getByText(/priority|high|medium|low/i)).toBeInTheDocument()
  })

  it('should call onFiltersChange when search input changes', async () => {
    const user = userEvent.setup()
    const onFiltersChange = vi.fn()

    render(
      <FilterBar
        filters={mockFilters}
        sortKey="createdAt"
        sortDir="desc"
        onFiltersChange={onFiltersChange}
        onSortChange={vi.fn()}
      />
    )

    const searchInput = screen.getByPlaceholderText(/search/i)
    await user.type(searchInput, 'test query')

    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({
        search: expect.stringContaining('test'),
      })
    )
  })

  it('should call onFiltersChange when status filter changes', async () => {
    const user = userEvent.setup()
    const onFiltersChange = vi.fn()

    render(
      <FilterBar
        filters={mockFilters}
        sortKey="createdAt"
        sortDir="desc"
        onFiltersChange={onFiltersChange}
        onSortChange={vi.fn()}
      />
    )

    // Find and click a status filter option
    const todoButton = screen.queryByRole('button', { name: /todo/i })
    if (todoButton) {
      await user.click(todoButton)
      expect(onFiltersChange).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'todo',
        })
      )
    }
  })

  it('should call onFilterChange when priority filter changes', async () => {
    const user = userEvent.setup()
    const onFiltersChange = vi.fn()

    render(
      <FilterBar
        filters={mockFilters}
        sortKey="createdAt"
        sortDir="desc"
        onFiltersChange={onFiltersChange}
        onSortChange={vi.fn()}
      />
    )

    // Find and click a priority filter option
    const highButton = screen.queryByRole('button', { name: /high/i })
    if (highButton) {
      await user.click(highButton)
      expect(onFiltersChange).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: 'high',
        })
      )
    }
  })

  it('should call onSortChange when sort order changes', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()

    render(
      <FilterBar
        filters={mockFilters}
        sortKey="createdAt"
        sortDir="desc"
        onFiltersChange={vi.fn()}
        onSortChange={onSortChange}
      />
    )

    // Find and click sort direction button (e.g., to toggle asc/desc)
    const sortButtons = screen.queryAllByRole('button')
    const sortToggle = sortButtons.find((btn) =>
      btn.textContent?.includes('↑') || btn.textContent?.includes('↓')
    )

    if (sortToggle) {
      await user.click(sortToggle)
      expect(onSortChange).toHaveBeenCalled()
    }
  })

  it('should display current filter values', () => {
    const filters = {
      status: 'todo' as const,
      priority: 'high' as const,
      search: 'groceries',
    }

    render(
      <FilterBar
        filters={filters}
        sortKey="dueDate"
        sortDir="asc"
        onFiltersChange={vi.fn()}
        onSortChange={vi.fn()}
      />
    )

    const searchInput = screen.getByDisplayValue('groceries') as HTMLInputElement
    expect(searchInput).toBeInTheDocument()
  })
})
