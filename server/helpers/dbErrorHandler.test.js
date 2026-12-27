import { describe, expect, it } from 'vitest'
import errorHandler from './dbErrorHandler'

describe('database error messages', () => {
  it('identifies a duplicate email without exposing the database error', () => {
    expect(errorHandler.getErrorMessage({
      code: 11000,
      keyValue: { email: 'student@example.com' },
      message: 'E11000 duplicate key error'
    })).toBe('Email already exists')
  })

  it('provides a safe fallback when duplicate-key metadata is missing', () => {
    expect(errorHandler.getErrorMessage({ code: 11000 })).toBe('A record with these details already exists')
  })
})
