import mongoose from 'mongoose'

const LiveClassSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.ObjectId, ref: 'Course', required: true, index: true },
  createdBy: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  room: { type: String, required: true, unique: true },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 10, max: 240 },
  created: { type: Date, default: Date.now }
})

export const LiveClass = mongoose.model('LiveClass', LiveClassSchema)

const LiveClassAttendanceSchema = new mongoose.Schema({
  liveClass: { type: mongoose.Schema.ObjectId, ref: 'LiveClass', required: true },
  course: { type: mongoose.Schema.ObjectId, ref: 'Course', required: true },
  student: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  firstJoinedAt: { type: Date, required: true },
  lastJoinedAt: { type: Date, required: true },
  lastLeftAt: Date,
  lastHeartbeatAt: { type: Date, required: true },
  durationSeconds: { type: Number, default: 0 },
  joinCount: { type: Number, default: 1 },
  active: { type: Boolean, default: true }
})

LiveClassAttendanceSchema.index({ liveClass: 1, student: 1 }, { unique: true })

export const LiveClassAttendance = mongoose.model('LiveClassAttendance', LiveClassAttendanceSchema)
