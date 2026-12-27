// @vitest-environment node
import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import authLimiter from './auth-limiter'

const app = express()
app.use(express.json())
app.post('/signin', authLimiter, (req, res) => {
  res.sendStatus(req.body.valid ? 200 : 401)
})

describe('authentication rate limiting', () => {
  it('allows more than ten different successful accounts on one network', async () => {
    for (let i = 0; i < 12; i += 1) {
      const response = await request(app)
        .post('/signin')
        .send({ email: `learner${i}@example.test`, valid: true })
      expect(response.status).toBe(200)
    }
  })

  it('limits repeated failures against the same account ignoring case', async () => {
    for (let i = 0; i < 10; i += 1) {
      const response = await request(app)
        .post('/signin')
        .send({ email: 'account@example.test', valid: false })
      expect(response.status).toBe(401)
    }
    const response = await request(app)
      .post('/signin')
      .send({ email: 'Account@EXAMPLE.TEST', valid: false })
    expect(response.status).toBe(429)
  })
})
