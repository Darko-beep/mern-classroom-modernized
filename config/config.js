import 'dotenv/config'

const env = process.env.NODE_ENV || 'development'
const jwtSecret = (process.env.JWT_SECRET || '').trim()
if (!jwtSecret) {
  throw new Error('JWT_SECRET must be set')
}
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters')
}
const adminUserId = (process.env.ADMIN_USER_ID || '').trim().toLowerCase()
if (adminUserId && !/^[a-f\d]{24}$/i.test(adminUserId)) {
  throw new Error('ADMIN_USER_ID must be a MongoDB ObjectId')
}
const maxVideoUploadBytes = Number(process.env.MAX_VIDEO_UPLOAD_BYTES || 262144000)
if (!Number.isSafeInteger(maxVideoUploadBytes) || maxVideoUploadBytes <= 0) {
  throw new Error('MAX_VIDEO_UPLOAD_BYTES must be a positive integer')
}
const maxCourseImageBytes = Number(process.env.MAX_COURSE_IMAGE_BYTES || 2097152)
if (!Number.isSafeInteger(maxCourseImageBytes) || maxCourseImageBytes <= 0) {
  throw new Error('MAX_COURSE_IMAGE_BYTES must be a positive integer')
}
const jitsiJwtSecret = process.env.JITSI_JWT_SECRET
if (env === 'production' && !jitsiJwtSecret) {
  throw new Error('JITSI_JWT_SECRET must be set in production')
}
const jitsiBaseUrl = process.env.JITSI_BASE_URL || 'https://localhost:8000'
if (!/^https?:\/\/[^/]+\/?$/i.test(jitsiBaseUrl)) {
  throw new Error('JITSI_BASE_URL must be an HTTP(S) origin without a path')
}
const smtpPort = Number(process.env.SMTP_PORT || 587)
if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
  throw new Error('SMTP_PORT must be a valid port number')
}
const smtpHost = (process.env.SMTP_HOST || '').trim()
const smtpUser = process.env.SMTP_USER || ''
const smtpPass = process.env.SMTP_PASS || ''
const mailFrom = (process.env.MAIL_FROM || '').trim()
const appBaseUrl = (process.env.APP_BASE_URL || 'http://localhost:5173').replace(/\/$/, '')
let validAppBaseUrl = false
try {
  const parsedAppBaseUrl = new URL(appBaseUrl)
  validAppBaseUrl = ['http:', 'https:'].includes(parsedAppBaseUrl.protocol) &&
    parsedAppBaseUrl.origin === appBaseUrl
} catch (err) {
  validAppBaseUrl = false
}
const smtpCredentialsValid = Boolean(smtpUser) === Boolean(smtpPass)
const smtpSettingsProvided = Boolean(smtpHost || smtpUser || smtpPass || mailFrom)
if (smtpSettingsProvided && (!smtpHost || !mailFrom || !smtpCredentialsValid)) {
  throw new Error('Configure SMTP_HOST and MAIL_FROM, and provide both SMTP_USER and SMTP_PASS or neither')
}
const smtpConfigured = Boolean(smtpHost && mailFrom && smtpCredentialsValid)

const config = {
  env,
  port: process.env.PORT || 3000,
  mediaStorageDir: process.env.MEDIA_STORAGE_DIR || 'data/media',
  maxVideoUploadBytes,
  maxCourseImageBytes,
  jitsiBaseUrl: jitsiBaseUrl.replace(/\/$/, ''),
  jitsiDomain: process.env.JITSI_DOMAIN || 'meet.jitsi',
  jitsiJwtAppId: process.env.JITSI_JWT_APP_ID || 'mern-classroom',
  jitsiJwtSecret: jitsiJwtSecret || 'local-jitsi-secret-change-me',
  jwtSecret,
  adminUserId,
  appBaseUrl,
  validAppBaseUrl,
  mailFrom,
  smtp: smtpConfigured ? {
    host: smtpHost,
    port: smtpPort,
    secure: process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : smtpPort === 465,
    ...(smtpUser ? { auth: { user: smtpUser, pass: smtpPass } } : {})
  } : null,
  mongoUri: process.env.MONGODB_URI ||
    process.env.MONGO_HOST ||
    'mongodb://' + (process.env.IP || 'localhost') + ':' +
    (process.env.MONGO_PORT || '27017') +
    '/mernproject'
}

export default config
