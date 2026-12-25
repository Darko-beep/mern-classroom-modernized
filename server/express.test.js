// @vitest-environment node
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './express'

describe('Express application', () => {
  it('returns a health response without requiring a database connection', async () => {
    const response = await request(app).get('/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })

  it('validates sign-in requests before accessing the database', async () => {
    const response = await request(app)
      .post('/auth/signin')
      .send({ email: 'not-an-email', password: '' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Invalid request body')
    expect(response.body.details.fieldErrors.email).toBeDefined()
  })

  it('validates teacher portal sign-in credentials before database access', async () => {
    const response = await request(app)
      .post('/auth/teacher/signin')
      .send({ email: 'invalid-email', password: 'valid-pass' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Invalid request body')
  })

  it('returns JSON for unknown API routes', async () => {
    const response = await request(app).get('/api/not-a-route')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'Not found' })
  })

  it('protects admin study and teacher-role endpoints from unauthenticated requests', async () => {
    const studies = await request(app).get('/api/admin/studies')
    const role = await request(app)
      .put('/api/admin/users/507f1f77bcf86cd799439011/educator')
      .send({ educator: true })

    expect(studies.status).toBe(401)
    expect(role.status).toBe(401)
  })
})
