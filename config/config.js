import 'dotenv/config'

const env = process.env.NODE_ENV || 'development'
const jwtSecret = process.env.JWT_SECRET
if (env === 'production' && !jwtSecret) {
  throw new Error('JWT_SECRET must be set in production')
}
const adminUserId = (process.env.ADMIN_USER_ID || '').trim().toLowerCase()
if (adminUserId && !/^[a-f\d]{24}$/i.test(adminUserId)) {
  throw new Error('ADMIN_USER_ID must be a MongoDB ObjectId')
}
const maxVideoUploadBytes = Number(process.env.MAX_VIDEO_UPLOAD_BYTES || 262144000)
if (!Number.isSafeInteger(maxVideoUploadBytes) || maxVideoUploadBytes <= 0) {
  throw new Error('MAX_VIDEO_UPLOAD_BYTES must be a positive integer')
}
const jitsiJwtSecret = process.env.JITSI_JWT_SECRET
if (env === 'production' && !jitsiJwtSecret) {
  throw new Error('JITSI_JWT_SECRET must be set in production')
}
const jitsiBaseUrl = process.env.JITSI_BASE_URL || 'https://localhost:8000'
if (!/^https?:\/\/[^/]+\/?$/i.test(jitsiBaseUrl)) {
  throw new Error('JITSI_BASE_URL must be an HTTP(S) origin without a path')
}

const config = {
  env,
  port: process.env.PORT || 3000,
  mediaStorageDir: process.env.MEDIA_STORAGE_DIR || 'data/media',
  maxVideoUploadBytes,
  jitsiBaseUrl: jitsiBaseUrl.replace(/\/$/, ''),
  jitsiDomain: process.env.JITSI_DOMAIN || 'meet.jitsi',
  jitsiJwtAppId: process.env.JITSI_JWT_APP_ID || 'mern-classroom',
  jitsiJwtSecret: jitsiJwtSecret || 'local-jitsi-secret-change-me',
  jwtSecret: jwtSecret || 'local-development-secret-change-me',
  adminUserId,
  mongoUri: process.env.MONGODB_URI ||
    process.env.MONGO_HOST ||
    'mongodb://' + (process.env.IP || 'localhost') + ':' +
    (process.env.MONGO_PORT || '27017') +
    '/mernproject'
}

export default config
