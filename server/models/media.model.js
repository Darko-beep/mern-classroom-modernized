import mongoose from 'mongoose'

const MediaSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.ObjectId, ref: 'Course', required: true, index: true },
  owner: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  fileName: { type: String, required: true, unique: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  created: { type: Date, default: Date.now }
})

export default mongoose.model('Media', MediaSchema)
