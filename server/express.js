import express from 'express'
import path from 'path'
import cookieParser from 'cookie-parser'
import compress from 'compression'
import cors from 'cors'
import helmet from 'helmet'
import userRoutes from './routes/user.routes'
import authRoutes from './routes/auth.routes'
import courseRoutes from './routes/course.routes'
import enrollmentRoutes from './routes/enrollment.routes'
import adminRoutes from './routes/admin.routes'
import activityRoutes from './routes/activity.routes'
import liveClassRoutes from './routes/live-class.routes'
import csrfProtection from './middleware/csrf-protection'
import config from '../config/config'

const CURRENT_WORKING_DIR = process.cwd()
const app = express()

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(cookieParser())
app.use(compress())
// secure apps by setting various HTTP headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'script-src': ["'self'", config.jitsiBaseUrl],
      'frame-src': ["'self'", config.jitsiBaseUrl],
      'media-src': ["'self'", 'https:']
    }
  }
}))
// enable CORS - Cross Origin Resource Sharing
app.use(cors())
app.get('/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api', csrfProtection)
app.use('/auth', csrfProtection)

// mount routes
app.use('/', userRoutes)
app.use('/', authRoutes)
app.use('/', courseRoutes)
app.use('/', enrollmentRoutes)
app.use('/', adminRoutes)
app.use('/', activityRoutes)
app.use('/', liveClassRoutes)

const clientBuildPath = path.join(CURRENT_WORKING_DIR, 'dist')
app.use(express.static(clientBuildPath))
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/auth/')) {
    return next()
  }
  res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
    if (err) next(err)
  })
})

app.use((req, res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/') ||
      req.path === '/auth' || req.path.startsWith('/auth/')) {
    return res.status(404).json({ error: 'Not found' })
  }
  return next()
})

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ error: `${err.name}: ${err.message}` })
  }
  const status = err.status || err.statusCode || 500
  if (status >= 500) console.error(err)
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message
  })
})

export default app
