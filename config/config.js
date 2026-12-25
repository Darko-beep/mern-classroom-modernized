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

const config = {
  env,
  port: process.env.PORT || 3000,
  jwtSecret: jwtSecret || 'local-development-secret-change-me',
  adminUserId,
  mongoUri: process.env.MONGODB_URI ||
    process.env.MONGO_HOST ||
    'mongodb://' + (process.env.IP || 'localhost') + ':' +
    (process.env.MONGO_PORT || '27017') +
    '/mernproject'
}

export default config
