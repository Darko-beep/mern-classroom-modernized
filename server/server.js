import config from './../config/config'
import app from './express'
import mongoose from 'mongoose'
import Enrollment from './models/enrollment.model'
import User from './models/user.model'

const start = async () => {
  try {
    await mongoose.connect(config.mongoUri)
    await User.createIndexes()
    await Enrollment.createIndexes()
    const server = app.listen(config.port, () => {
      console.info('Server started on port %s.', config.port)
    })
    server.on('error', (err) => {
      console.error('Unable to start server:', err.message)
      process.exitCode = 1
    })
  } catch (err) {
    console.error('Unable to start server or initialize database indexes:', err.message)
    process.exitCode = 1
  }
}

start()
