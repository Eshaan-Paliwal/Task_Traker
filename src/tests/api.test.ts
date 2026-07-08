import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchTasks, createTask, FetchTasksResult } from '../lib/api'
import * as authLib from '../lib/auth'

describe('API Client', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  describe('fetchTasks', () => {
    it('should return paginated response from API', async () => {
      const mockResponse: FetchTasksResult = {
        items: [
          {
            id: '1',
            title: 'Task 1',
            description: 'Desc 1',
            priority: 'high',
            status: 'todo',
            dueDate: '2025-12-31',
            createdAt: '2025-01-01T00:00:00Z',
            updatedAt: '2025-01-01T00:00:00Z',
          },
        ],
        nextCursor: 'next-cursor',
        hasMore: true,
      }

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({
            success: true,
            data: mockResponse.items,
            nextCursor: mockResponse.nextCursor,
            hasMore: mockResponse.hasMore,
          }),
        } as Response)
      )

      const result = await fetchTasks(
        { status: 'all', priority: 'all', search: '' },
        'createdAt',
        'desc'
      )

      expect(result.items).toEqual(mockResponse.items)
      expect(result.hasMore).toBe(true)
      expect(result.nextCursor).toBe('next-cursor')
    })

    it('should include token in Authorization header when available', async () => {
      const token = 'test-token-123'
      localStorage.setItem('auth-token', token)

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: true,
              data: [],
              nextCursor: null,
              hasMore: false,
            }),
        } as Response)
      )

      await fetchTasks(
        { status: 'all', priority: 'all', search: '' },
        'createdAt',
        'desc'
      )

      expect(global.fetch).toHaveBeenCalled()
      const call = (global.fetch as any).mock.calls[0]
      expect(call[1].headers['Authorization']).toBe(`Bearer ${token}`)
    })

    it('should clear token on 401 response', async () => {
      localStorage.setItem('auth-token', 'old-token')
      const clearTokenSpy = vi.spyOn(authLib, 'clearToken')

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          json: () => Promise.resolve({ message: 'Unauthorized' }),
        } as Response)
      )

      try {
        await fetchTasks(
          { status: 'all', priority: 'all', search: '' },
          'createdAt',
          'desc'
        )
      } catch {
        // Expected to throw
      }

      expect(clearTokenSpy).toHaveBeenCalled()
    })

    it('should return all tasks in demo mode', async () => {
      // In demo mode, VITE_API_URL is not set, so it uses localStorage
      const result = await fetchTasks(
        { status: 'all', priority: 'all', search: '' },
        'createdAt',
        'desc'
      )

      // Demo mode returns everything as one page
      expect(result.hasMore).toBe(false)
      expect(result.nextCursor).toBeNull()
      expect(Array.isArray(result.items)).toBe(true)
    })
  })

  describe('createTask', () => {
    it('should create a task via API', async () => {
      const newTask = {
        title: 'New Task',
        description: 'A new task',
        priority: 'medium' as const,
        status: 'todo' as const,
        dueDate: '2025-12-31',
      }

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 201,
          json: () =>
            Promise.resolve({
              success: true,
              data: {
                id: '1',
                ...newTask,
                createdAt: '2025-01-01T00:00:00Z',
                updatedAt: '2025-01-01T00:00:00Z',
              },
            }),
        } as Response)
      )

      const result = await createTask(newTask)

      expect(result.title).toBe('New Task')
      expect(result.id).toBe('1')
    })

    it('should throw error on failed creation', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 422,
          json: () =>
            Promise.resolve({
              success: false,
              message: 'Validation failed',
              errors: [{ field: 'title', message: 'Too short' }],
            }),
        } as Response)
      )

      expect(
        createTask({
          title: 'X',
          description: '',
          priority: 'high',
          status: 'todo',
          dueDate: '2025-12-31',
        })
      ).rejects.toThrow()
    })
  })
})
