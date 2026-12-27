import { describe, expect, it } from 'vitest'
import {
  courseCreateFieldsSchema,
  courseLessonsSchema,
  courseUpdateFieldsSchema,
  activityCreateSchema,
  activityResourceSchema,
  profileUpdateSchema,
  liveClassCreateSchema,
  liveClassAttendanceEventSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  signUpSchema
} from '../shared/contracts'

describe('course request contracts', () => {
  it('validates password recovery requests and minimum password length', () => {
    expect(passwordResetRequestSchema.safeParse({ email: 'student@example.com' }).success).toBe(true)
    expect(passwordResetRequestSchema.safeParse({ email: 'not-an-email' }).success).toBe(false)
    expect(passwordResetSchema.safeParse({
      token: 'a'.repeat(64),
      password: 'new-classroom-pass'
    }).success).toBe(true)
    expect(passwordResetSchema.safeParse({
      token: 'short',
      password: '123'
    }).success).toBe(false)
  })

  it('normalizes account email addresses for signup and profile edits', () => {
    expect(signUpSchema.parse({
      name: 'Student',
      email: ' Student@EXAMPLE.com ',
      password: 'classroom-pass'
    }).email).toBe('student@example.com')
    expect(profileUpdateSchema.parse({ email: ' Student@EXAMPLE.com ' }).email)
      .toBe('student@example.com')
  })

  it('allows a new course to use the model default for unpublished status', () => {
    expect(courseCreateFieldsSchema.safeParse({
      name: 'Intro to MERN',
      category: 'Programming'
    }).success).toBe(true)
  })

  it('parses published form values into booleans', () => {
    expect(courseUpdateFieldsSchema.parse({ published: 'true' }).published).toBe(true)
    expect(courseUpdateFieldsSchema.parse({ published: 'false' }).published).toBe(false)
  })

  it('retains existing lesson IDs when validating course edits', () => {
    const lessons = [{
      _id: '507f1f77bcf86cd799439011',
      title: 'Lesson 1',
      content: 'Introduction'
    }]

    expect(courseLessonsSchema.parse(lessons)).toEqual(lessons)
  })

  it('does not accept educator role assignment during public signup', () => {
    const signup = signUpSchema.parse({
      name: 'Student',
      email: 'student@example.com',
      password: 'classroom-pass',
      educator: true
    })

    expect(signup).not.toHaveProperty('educator')
  })

  it('accepts optional contact and about details while validating phone format', () => {
    const signup = signUpSchema.parse({
      name: 'Student',
      email: 'student@example.com',
      password: 'classroom-pass',
      phone: '+1 (555) 123-4567',
      about: 'Learning web development.'
    })

    expect(signup.phone).toBe('+1 (555) 123-4567')
    expect(signUpSchema.safeParse({
      name: 'Student',
      email: 'student@example.com',
      password: 'classroom-pass',
      phone: 'not a phone'
    }).success).toBe(false)
  })

  it('does not allow profile edits to change educator privileges', () => {
    const profile = profileUpdateSchema.parse({
      name: 'Updated Name',
      educator: true
    })

    expect(profile).toEqual({ name: 'Updated Name' })
  })

  it('requires secure, complete multiple-choice questions for quizzes and exams', () => {
    const invalid = activityCreateSchema.safeParse({
      title: 'Week one quiz',
      kind: 'quiz',
      questions: [{
        prompt: 'Which answer is correct?',
        options: ['A', 'B'],
        correctAnswer: 'C'
      }]
    })
    expect(invalid.success).toBe(false)
  })

  it('allows assignments with free-response questions and due dates', () => {
    const activity = activityCreateSchema.parse({
      title: 'Essay',
      kind: 'assignment',
      dueAt: '2026-12-30T12:00:00.000Z',
      questions: [{ prompt: 'Explain the topic.' }]
    })
    expect(activity.questions[0].options).toEqual([])
  })

  it('rejects non-HTTP resource schemes', () => {
    expect(activityResourceSchema.safeParse({
      title: 'Unsafe resource',
      type: 'link',
      url: 'javascript:alert(1)'
    }).success).toBe(false)
  })

  it('validates live class schedules and bounded meeting duration', () => {
    expect(liveClassCreateSchema.safeParse({
      title: 'Weekly lesson',
      startsAt: '2026-12-30T12:00:00.000Z',
      durationMinutes: 60
    }).success).toBe(true)
    expect(liveClassCreateSchema.safeParse({
      title: 'Too long',
      startsAt: '2026-12-30T12:00:00.000Z',
      durationMinutes: 500
    }).success).toBe(false)
  })

  it('accepts only supported automatic attendance events', () => {
    expect(liveClassAttendanceEventSchema.safeParse({ event: 'heartbeat' }).success).toBe(true)
    expect(liveClassAttendanceEventSchema.safeParse({ event: 'present' }).success).toBe(false)
  })
})
