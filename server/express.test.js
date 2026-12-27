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

  it('validates password recovery requests before looking up an account', async () => {
    const forgot = await request(app)
      .post('/auth/password/forgot')
      .send({ email: 'not-an-email' })
    const reset = await request(app)
      .post('/auth/password/reset')
      .send({ token: 'short', password: '123' })

    expect(forgot.status).toBe(400)
    expect(reset.status).toBe(400)
    expect(forgot.body.error).toBe('Invalid request body')
    expect(reset.body.error).toBe('Invalid request body')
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

  it('requires admin authorization before listing account names and emails', async () => {
    const response = await request(app).get('/api/users')
    expect(response.status).toBe(401)
  })

  it('does not publish compiled server or configuration files as static content', async () => {
    const serverFile = await request(app).get('/server/server.js')
    const configFile = await request(app).get('/config/config.js')
    expect(serverFile.status).toBe(200)
    expect(serverFile.headers['content-type']).toMatch(/html/)
    expect(serverFile.text).not.toContain('mongoose.connect')
    expect(configFile.status).toBe(200)
    expect(configFile.headers['content-type']).toMatch(/html/)
  })

  it('requires a matching CSRF token for cookie-authenticated API writes', async () => {
    const rejected = await request(app)
      .post('/api/unmapped')
      .set('Cookie', 't=present')

    const accepted = await request(app)
      .post('/api/unmapped')
      .set('Cookie', 't=present; csrfToken=matching-token')
      .set('X-CSRF-Token', 'matching-token')

    expect(rejected.status).toBe(403)
    expect(rejected.body.error).toBe('CSRF token required')
    expect(accepted.status).toBe(404)
  })

  it('allows signout only with CSRF protection when a session cookie exists', async () => {
    const rejected = await request(app)
      .post('/auth/signout')
      .set('Cookie', 't=present')
    const accepted = await request(app)
      .post('/auth/signout')
      .set('Cookie', 't=present; csrfToken=matching-token')
      .set('X-CSRF-Token', 'matching-token')

    expect(rejected.status).toBe(403)
    expect(accepted.status).toBe(200)
    expect(accepted.headers['set-cookie'].join(';')).toContain('t=;')
  })

  it('issues a CSRF token and matching cookie for existing sessions', async () => {
    const response = await request(app).get('/auth/csrf')

    expect(response.status).toBe(200)
    expect(response.body.csrfToken).toMatch(/^[a-f\d]{64}$/)
    expect(response.headers['set-cookie'].join(';')).toContain('csrfToken=')
  })

  it('requires a signed-in account before serving uploaded media', async () => {
    const response = await request(app).get('/api/media/507f1f77bcf86cd799439011')

    expect(response.status).toBe(401)
  })

  it('protects live class listings, room tokens, and attendance from anonymous requests', async () => {
    const classes = await request(app).get('/api/courses/507f1f77bcf86cd799439011/live-classes')
    const token = await request(app).get('/api/live-classes/507f1f77bcf86cd799439011/join')
    const attendance = await request(app)
      .post('/api/live-classes/507f1f77bcf86cd799439011/attendance')
      .send({ event: 'joined' })

    expect(classes.status).toBe(401)
    expect(token.status).toBe(401)
    expect(attendance.status).toBe(401)
  })
})
