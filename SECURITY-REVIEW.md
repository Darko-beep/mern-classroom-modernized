# Security review

Review date: 2026-12-27. This report records the remediation state of the
security and reliability issues identified for this application. It is not a
penetration test or a claim that the application is production-ready.

## Remediated

- Enrollment responses limit populated instructor and student fields; `/api/users`
  requires administrator authorization.
- Login JWTs expire after one day. `JWT_SECRET` is required in all environments
  and must contain at least 32 characters.
- Docker Compose does not publish MongoDB's port and requires `JWT_SECRET`
  rather than providing a public fallback.
- Production serves only `dist/client`; unrestricted CORS was removed.
- Course images are size-limited and validated by file signature. Lesson resource
  links are restricted to HTTP(S) or managed media URLs.
- Public course pages no longer reveal lesson content or resource links, and
  enrollment statistics are restricted for unpublished courses.
- Quiz/exam submissions are single-attempt; assignment updates are blocked after
  grading. Enrollment uniqueness, case-normalized email addresses, and
  per-account authentication rate limits are enforced.
- Lesson progress is reconciled by lesson identity. Course and teacher deletion
  clean up dependent records and media. Teachers can edit and delete activities
  and live classes.
- Duplicate-key errors identify the duplicated field. Course image uploads are
  capped at 2 MiB by default.
- Mongoose 9 callback and document-removal APIs were replaced where used by the
  course and enrollment controllers.

## Remaining limitation: attendance verification

Attendance event requests require a short-lived signed token scoped to the
authenticated user and live class, and are rejected outside the class window.
This prevents unauthenticated and out-of-window reports, but the browser can
still report attendance without proving that the student actually joined the
Jitsi room. Reliable verification requires authenticated server-side Jitsi
participant events or an equivalent trusted meeting integration.

## Deployment and migration notes

- Existing duplicate course/student enrollments or email addresses that differ
  only by case must be reconciled before the unique indexes can be created.
  Back up the database and preserve enrollment progress before resolving
  duplicates.
- The enrollment uniqueness constraint prevents duplicates after its index is
  successfully created; it does not automatically merge existing records.
- Attendance remains browser-reported and is not proctoring or proof of identity.
- Express and React Router use separate compatible `path-to-regexp` versions;
  the latest production dependency audit reported no vulnerabilities.
