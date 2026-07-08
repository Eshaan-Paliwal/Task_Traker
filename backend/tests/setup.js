import { beforeAll, afterAll, afterEach, vi } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'

let mongoServer

// Start in-memory MongoDB instance
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  const uri = mongoServer.getUri()
  await mongoose.connect(uri)
  
  // Set JWT_SECRET for tests
  process.env.JWT_SECRET = 'test-secret-key'
})

// Clear all collections after each test
afterEach(async () => {
  const collections = mongoose.connection.collections
  for (const key in collections) {
    await collections[key].deleteMany({})
  }
})

// Stop MongoDB server after all tests
afterAll(async () => {
  await mongoose.disconnect()
  await mongoServer.stop()
})
