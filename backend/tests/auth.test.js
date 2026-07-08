import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { app } from '../server'
import User from '../models/User'

describe('Auth Routes', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        })

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(res.body.data.user.email).toBe('john@example.com')
      expect(res.body.data.user.name).toBe('John Doe')
      expect(res.body.data.token).toBeDefined()
      expect(res.body.data.user.password).toBeUndefined()
    })

    it('should reject duplicate email', async () => {
      // Create first user
      await User.create({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123'
      })

      // Try to create second with same email
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Bob',
          email: 'alice@example.com',
          password: 'password123'
        })

      expect(res.status).toBe(409)
      expect(res.body.success).toBe(false)
      expect(res.body.message).toContain('Email already in use')
    })

    it('should validate email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John',
          email: 'invalid-email',
          password: 'password123'
        })

      expect(res.status).toBe(422)
      expect(res.body.success).toBe(false)
    })

    it('should validate password length', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John',
          email: 'john@example.com',
          password: 'short'
        })

      expect(res.status).toBe(422)
      expect(res.body.success).toBe(false)
    })
  })

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      // Create user
      await User.create({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123'
      })

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@example.com',
          password: 'password123'
        })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.user.email).toBe('alice@example.com')
      expect(res.body.data.token).toBeDefined()
    })

    it('should reject invalid password', async () => {
      await User.create({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123'
      })

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@example.com',
          password: 'wrongpassword'
        })

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
    })

    it('should reject non-existent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'notfound@example.com',
          password: 'password123'
        })

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
    })
  })

  describe('GET /api/auth/me', () => {
    it('should return current user with valid token', async () => {
      // Create user
      const user = await User.create({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'password123'
      })

      // Login to get token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'charlie@example.com',
          password: 'password123'
        })

      const token = loginRes.body.data.token

      // Get /me with token
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.email).toBe('charlie@example.com')
      expect(res.body.data.name).toBe('Charlie')
    })

    it('should reject request without token', async () => {
      const res = await request(app).get('/api/auth/me')

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
    })

    it('should reject request with invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
    })
  })
})
