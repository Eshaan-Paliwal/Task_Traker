import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { app } from '../server'
import User from '../models/User'
import Task from '../models/Task'

describe('Task Routes', () => {
  let user1Token
  let user2Token
  let user1Id
  let user2Id

  // Create two users with tokens
  beforeEach = async () => {
    // User 1
    const user1 = await User.create({
      name: 'User One',
      email: 'user1@example.com',
      password: 'password123'
    })
    user1Id = user1._id.toString()

    const login1 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user1@example.com',
        password: 'password123'
      })
    user1Token = login1.body.data.token

    // User 2
    const user2 = await User.create({
      name: 'User Two',
      email: 'user2@example.com',
      password: 'password123'
    })
    user2Id = user2._id.toString()

    const login2 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user2@example.com',
        password: 'password123'
      })
    user2Token = login2.body.data.token
  }

  describe('POST /api/tasks', () => {
    it('should create a task for authenticated user', async () => {
      beforeEach()

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'Test Task',
          description: 'A test task',
          priority: 'high',
          status: 'todo',
          dueDate: '2025-12-31'
        })

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(res.body.data.title).toBe('Test Task')
      expect(res.body.data.user).toBe(user1Id)
    })

    it('should reject unauthenticated request', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({
          title: 'Test Task',
          description: 'A test task',
          priority: 'high',
          status: 'todo',
          dueDate: '2025-12-31'
        })

      expect(res.status).toBe(401)
    })

    it('should validate required fields', async () => {
      beforeEach()

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'ab', // too short
          priority: 'high'
        })

      expect(res.status).toBe(422)
      expect(res.body.success).toBe(false)
    })
  })

  describe('GET /api/tasks', () => {
    it('should return only user\'s tasks', async () => {
      beforeEach()

      // Create tasks for user 1
      await Task.create({ title: 'Task 1', user: user1Id, dueDate: '2025-12-31' })
      await Task.create({ title: 'Task 2', user: user1Id, dueDate: '2025-12-31' })

      // Create tasks for user 2
      await Task.create({ title: 'Task 3', user: user2Id, dueDate: '2025-12-31' })

      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${user1Token}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(2)
      expect(res.body.data.every((t) => t.title !== 'Task 3')).toBe(true)
    })

    it('should support pagination with cursor', async () => {
      beforeEach()

      // Create 5 tasks for user 1
      for (let i = 1; i <= 5; i++) {
        await Task.create({
          title: `Task ${i}`,
          user: user1Id,
          dueDate: '2025-12-31'
        })
      }

      // Get first page (limit 2)
      const page1 = await request(app)
        .get('/api/tasks?limit=2')
        .set('Authorization', `Bearer ${user1Token}`)

      expect(page1.status).toBe(200)
      expect(page1.body.data.length).toBe(2)
      expect(page1.body.hasMore).toBe(true)
      expect(page1.body.nextCursor).toBeDefined()

      // Get second page using cursor
      const page2 = await request(app)
        .get(`/api/tasks?limit=2&cursor=${page1.body.nextCursor}`)
        .set('Authorization', `Bearer ${user1Token}`)

      expect(page2.status).toBe(200)
      expect(page2.body.data.length).toBe(2)
    })

    it('should filter by status', async () => {
      beforeEach()

      await Task.create({ title: 'Task 1', status: 'todo', user: user1Id, dueDate: '2025-12-31' })
      await Task.create({ title: 'Task 2', status: 'done', user: user1Id, dueDate: '2025-12-31' })

      const res = await request(app)
        .get('/api/tasks?status=todo')
        .set('Authorization', `Bearer ${user1Token}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
      expect(res.body.data[0].status).toBe('todo')
    })

    it('should filter by priority', async () => {
      beforeEach()

      await Task.create({ title: 'Task 1', priority: 'high', user: user1Id, dueDate: '2025-12-31' })
      await Task.create({ title: 'Task 2', priority: 'low', user: user1Id, dueDate: '2025-12-31' })

      const res = await request(app)
        .get('/api/tasks?priority=high')
        .set('Authorization', `Bearer ${user1Token}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
      expect(res.body.data[0].priority).toBe('high')
    })

    it('should search in title and description', async () => {
      beforeEach()

      await Task.create({
        title: 'Buy groceries',
        description: '',
        user: user1Id,
        dueDate: '2025-12-31'
      })
      await Task.create({
        title: 'Other task',
        description: 'Contains groceries',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .get('/api/tasks?search=groceries')
        .set('Authorization', `Bearer ${user1Token}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(2)
    })
  })

  describe('PUT /api/tasks/:id', () => {
    it('should update a task', async () => {
      beforeEach()

      const task = await Task.create({
        title: 'Original',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .put(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'Updated',
          priority: 'high',
          status: 'in-progress',
          description: 'New description',
          dueDate: '2026-01-15'
        })

      expect(res.status).toBe(200)
      expect(res.body.data.title).toBe('Updated')
    })

    it('should not allow user to update another user\'s task', async () => {
      beforeEach()

      const task = await Task.create({
        title: 'User 1 Task',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .put(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({
          title: 'Hacked',
          priority: 'high',
          status: 'todo',
          dueDate: '2025-12-31'
        })

      expect(res.status).toBe(404)
    })
  })

  describe('PATCH /api/tasks/:id/status', () => {
    it('should update task status', async () => {
      beforeEach()

      const task = await Task.create({
        title: 'Task',
        status: 'todo',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .patch(`/api/tasks/${task._id}/status`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ status: 'done' })

      expect(res.status).toBe(200)
      expect(res.body.data.status).toBe('done')
    })

    it('should not allow user to patch another user\'s task', async () => {
      beforeEach()

      const task = await Task.create({
        title: 'User 1 Task',
        status: 'todo',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .patch(`/api/tasks/${task._id}/status`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ status: 'done' })

      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/tasks/:id', () => {
    it('should delete a task', async () => {
      beforeEach()

      const task = await Task.create({
        title: 'Task to delete',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .delete(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${user1Token}`)

      expect(res.status).toBe(200)

      // Verify deleted
      const getRes = await request(app)
        .get(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${user1Token}`)

      expect(getRes.status).toBe(404)
    })

    it('should not allow user to delete another user\'s task', async () => {
      beforeEach()

      const task = await Task.create({
        title: 'User 1 Task',
        user: user1Id,
        dueDate: '2025-12-31'
      })

      const res = await request(app)
        .delete(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${user2Token}`)

      expect(res.status).toBe(404)
    })
  })
})
