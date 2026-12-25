import mongoose from 'mongoose'

const ResourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  type: { type: String, enum: ['link', 'video', 'document'], required: true },
  url: { type: String, required: true, maxlength: 2048 }
})

const QuestionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true, maxlength: 2000 },
  options: [{ type: String, trim: true, maxlength: 500 }],
  correctAnswer: { type: String, maxlength: 500 }
})

const ActivitySchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  kind: { type: String, enum: ['quiz', 'exam', 'assignment'], required: true },
  instructions: { type: String, maxlength: 10000 },
  dueAt: Date,
  resources: [ResourceSchema],
  questions: [QuestionSchema],
  created: { type: Date, default: Date.now },
  updated: Date
})

const SubmissionSchema = new mongoose.Schema({
  activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  answers: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    answer: { type: String, maxlength: 10000 }
  }],
  score: { type: Number, min: 0, max: 100 },
  feedback: { type: String, maxlength: 5000 },
  submittedAt: { type: Date, default: Date.now },
  gradedAt: Date
}, { timestamps: true })

SubmissionSchema.index({ activity: 1, student: 1 }, { unique: true })

export const Activity = mongoose.model('Activity', ActivitySchema)
export const ActivitySubmission = mongoose.model('ActivitySubmission', SubmissionSchema)
