import { z } from 'zod'

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier')
const contactPhone = z.string().trim().max(32).refine((value) => (
  value.length === 0 ||
  (/^[+()\d\s.-]+$/.test(value) && value.replace(/\D/g, '').length >= 7)
), 'Enter a valid phone number')
const profileAbout = z.string().trim().max(500)
const accountEmail = z.string().trim().email().max(254).transform((email) => email.toLowerCase())

export const signUpSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: accountEmail,
  password: z.string().min(6).max(1024),
  phone: contactPhone.optional(),
  about: profileAbout.optional()
})

export const signInSchema = z.object({
  email: accountEmail,
  password: z.string().min(1).max(1024)
})

export const passwordResetRequestSchema = z.object({
  email: accountEmail
})

export const passwordResetSchema = z.object({
  token: z.string().min(32).max(256),
  password: z.string().min(6).max(1024)
})

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: accountEmail.optional(),
  password: z.string().min(6).max(1024).optional(),
  phone: contactPhone.optional(),
  about: profileAbout.optional()
}).refine((profile) => Object.keys(profile).length > 0, 'At least one profile field is required')

export const educatorRoleSchema = z.object({
  educator: z.boolean()
})

export const lessonSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().max(10000).optional(),
  resource_url: z.string().trim().max(2048).optional().refine((value) => {
    if (!value) return true
    if (value.startsWith('/api/media/')) {
      return /^\/api\/media\/[a-f\d]{24}$/i.test(value)
    }
    try {
      const url = new URL(value)
      return ['http:', 'https:'].includes(url.protocol)
    } catch {
      return false
    }
  }, 'Resource links must be HTTP(S) or a managed media URL'),
  resource_type: z.enum(['link', 'video', 'document']).optional()
})

const courseLessonSchema = lessonSchema.extend({
  _id: objectId.optional()
})

export const lessonRequestSchema = z.object({
  lesson: lessonSchema
})

const safeResourceUrl = z.string().url().max(2048).refine((value) => (
  ['http:', 'https:'].includes(new URL(value).protocol)
), 'Resource URLs must use HTTP or HTTPS')

export const activityResourceSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(['link', 'video', 'document']),
  url: safeResourceUrl
})

const activityQuestionSchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  options: z.array(z.string().trim().min(1).max(500)).max(10).default([]),
  correctAnswer: z.string().trim().max(500).optional()
})

export const activityCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(['quiz', 'exam', 'assignment']),
  instructions: z.string().trim().max(10000).optional(),
  dueAt: z.string().datetime().optional(),
  resources: z.array(activityResourceSchema).max(20).optional(),
  questions: z.array(activityQuestionSchema).max(50).optional()
}).superRefine((activity, ctx) => {
  if (activity.kind === 'quiz' || activity.kind === 'exam') {
    if (!activity.questions?.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Quizzes and exams need at least one question', path: ['questions'] })
      return
    }
    activity.questions.forEach((question, index) => {
      if (!question.options || question.options.length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Each question needs at least two choices', path: ['questions', index, 'options'] })
      }
      if (question.options && new Set(question.options).size !== question.options.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Answer choices must be unique', path: ['questions', index, 'options'] })
      }
      if (!question.correctAnswer || !question.options?.includes(question.correctAnswer)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Choose a correct answer from the choices', path: ['questions', index, 'correctAnswer'] })
      }
    })
  }
  if (activity.kind === 'assignment' && !activity.questions?.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Assignments need at least one question', path: ['questions'] })
  }
  if (activity.kind === 'assignment' && activity.questions?.some((question) => question.options.length || question.correctAnswer)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Assignment questions must be free-response', path: ['questions'] })
  }
})

export const activitySubmissionSchema = z.object({
  answers: z.array(z.object({
    questionId: objectId,
    answer: z.string().trim().max(10000)
  })).min(1).max(50)
})

export const assignmentGradeSchema = z.object({
  score: z.number().min(0).max(100),
  feedback: z.string().trim().max(5000).optional()
})

export const activityUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  kind: z.enum(['quiz', 'exam', 'assignment']).optional(),
  instructions: z.string().trim().max(10000).optional(),
  dueAt: z.string().datetime().optional().nullable(),
  resources: z.array(activityResourceSchema).max(20).optional(),
  questions: z.array(activityQuestionSchema).max(50).optional()
}).refine((activity) => Object.keys(activity).length > 0, 'At least one activity field is required')

const courseFields = {
  name: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(100),
  description: z.string().max(10000).optional(),
  published: z.enum(['true', 'false']).optional().transform((value) => value === 'true')
}

export const courseCreateFieldsSchema = z.object(courseFields)
export const courseUpdateFieldsSchema = z.object({
  ...courseFields,
  name: courseFields.name.optional(),
  category: courseFields.category.optional(),
  published: courseFields.published.optional(),
  lessons: z.string().max(100000).optional()
}).partial()
export const courseLessonsSchema = z.array(courseLessonSchema).max(200)

export const enrollmentCompleteSchema = z.object({
  lessonStatusId: objectId,
  complete: z.boolean()
})

export const liveClassCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  startsAt: z.string().datetime(),
  durationMinutes: z.number().int().min(10).max(240)
})

export const liveClassAttendanceEventSchema = z.object({
  event: z.enum(['joined', 'heartbeat', 'left']),
  attendanceToken: z.string().min(32).max(4096).optional()
})

export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>
export type PasswordResetInput = z.infer<typeof passwordResetSchema>
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>
export type LessonInput = z.infer<typeof lessonSchema>
export type ActivityCreateInput = z.infer<typeof activityCreateSchema>
export type ActivitySubmissionInput = z.infer<typeof activitySubmissionSchema>
export type AssignmentGradeInput = z.infer<typeof assignmentGradeSchema>
export type CourseLessonInput = z.infer<typeof courseLessonSchema>
export type EnrollmentCompleteInput = z.infer<typeof enrollmentCompleteSchema>
export type LiveClassCreateInput = z.infer<typeof liveClassCreateSchema>
