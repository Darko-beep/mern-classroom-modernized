import config from './../config/config'
import app from './express'
import mongoose from 'mongoose'

const start = async () => {
  try {
    await mongoose.connect(config.mongoUri)
    const server = app.listen(config.port, () => {
      console.info('Server started on port %s.', config.port)
    })
    server.on('error', (err) => {
      console.error('Unable to start server:', err.message)
      process.exitCode = 1
    })
  } catch (err) {
    console.error('Unable to connect to MongoDB:', err.message)
    process.exitCode = 1
  }
}

start()
