# MERN Classroom

A classroom application for educators to create, edit, and publish courses with lessons, and for students to enroll and track lesson progress. The existing React, Express, and MongoDB feature set is retained while the tooling and server foundations are modernized incrementally.

## Requirements

- Node.js 20.19 or newer
- Yarn 1.22
- MongoDB 6 or newer, or Docker Compose

## Local development

1. Install dependencies with `yarn install`.
2. Copy `.env.example` to `.env` and replace `JWT_SECRET` with a unique random value of at least 32 characters.
3. Start MongoDB locally, then run `yarn dev`.
4. Open <http://localhost:5173>. The Vite development server proxies API and authentication requests to Express on port 3000.

`yarn dev:client` and `yarn dev:server` can also be started in separate terminals. `yarn development` remains as a compatibility alias.

## Docker Compose

Run `docker compose up --build` to start the application, MongoDB, and the self-hosted Jitsi Meet services. First copy `.env.example` to `.env` and replace `JWT_SECRET` with a unique random value of at least 32 characters; Compose intentionally refuses to start without it. The client is available on port 5173, the API on port 3000, and Jitsi on HTTPS port 8000. Open <https://localhost:8000> once and accept the Jitsi-generated self-signed certificate for local development; the embedded Jitsi IFrame API requires HTTPS. MongoDB, uploaded lesson videos, and Jitsi configuration persist in named Docker volumes. Local Jitsi service-password defaults are for development only; replace them before exposing the stack to other users and configure a trusted HTTPS certificate.

## Build and tests

- `yarn build` creates the Vite client bundle and transpiles the server.
- `yarn test` runs Vitest, React Testing Library, and Supertest checks.
- `yarn test:watch` runs Vitest in watch mode.
- `yarn typecheck` checks the strict TypeScript shared contracts.
- `yarn start` starts the production server after `yarn build`; set `NODE_ENV=production`, `MONGODB_URI`, and a unique `JWT_SECRET` of at least 32 characters.

The Express production server serves the built SPA and API from one origin. Startup fails in every environment if `JWT_SECRET` is missing or shorter than 32 characters.

The server creates unique indexes on enrollment course/student pairs and case-insensitive email addresses at startup. Existing duplicate enrollments or email addresses that differ only by case must be reviewed and reconciled before upgrading; index creation fails and the server will not start until duplicates are resolved. Back up the database first and preserve students' progress when reconciling records.

## Admin study oversight and teacher roles

Create the account that should administer the classroom, then set `ADMIN_USER_ID` to that account's MongoDB `_id` (a 24-character ObjectId) in `.env`. For a local MongoDB shell, retrieve it with `db.users.findOne({ email: "admin@example.com" }, { _id: 1 })`. Sign out and back in after setting the value. That account receives access to `/admin`, where it can review users, course enrollment, lesson completion progress, and completion dates, and grant or revoke teacher status. Admin access is checked against the immutable user ID on every protected API request, so changing an account email cannot grant admin rights. Set the same variable in your deployment environment or Docker Compose `.env`.

Public signup creates student accounts only. Users cannot assign themselves teacher status through profile editing; only the configured administrator can change teacher roles. Teachers can manage and monitor only courses they own.

## Separate teacher and student sign-in

Accounts have one effective role: admin (the configured `ADMIN_USER_ID`), teacher (the existing `educator: true` flag), or student. Existing accounts retain their current role when first upgraded; public signup creates student accounts. The old `educator` field remains as a compatibility representation, and admin changes that field only through the protected role-management endpoint.

Use `/student/signin` for learners, `/teacher/signin` for teachers, and `/admin/signin` for the configured administrator. These have separate titles and post-login destinations; the server checks the authenticated account role against the selected portal. `/signin` remains as a student-sign-in compatibility path. Teachers cannot enroll in or submit work for courses, and students cannot create or manage courses. Protected APIs read the account's current role from MongoDB, so role changes take effect without waiting for an old JWT to expire. Sign out and back in to refresh the displayed role and navigation after an admin role change.

## Course resources and assessments

Teachers can attach links, documents, direct video URLs, or upload MP4, MOV, WebM, and Ogg lesson videos. Uploaded files are stored outside the public static directory, streamed only to the course owner or enrolled students, and limited to 250 MB by default. Configure `MAX_VIDEO_UPLOAD_BYTES` and `MEDIA_STORAGE_DIR` to change that limit or storage path; back up the storage volume alongside MongoDB because the database stores video metadata and file references, not video contents. This local-volume option is intended for a single app instance and is not a video-transcoding or streaming platform.

Activities support multiple-choice quizzes and exams (automatically scored) and free-response assignments (reviewed and graded by the course teacher). Students access activities from their enrolled course, can update an ungraded submission, and see scores or teacher feedback. Deadlines are optional; submissions after a deadline and updates after grading are rejected.

## Live classes and attendance

Teachers can schedule Jitsi Meet sessions from their course page. Enrolled students join from their enrollment page during the session window. Jitsi is an open-source, self-hosted video-conferencing service; the Compose stack runs its web, Prosody, Jicofo, and JVB services. It is a live meeting tool, not a one-way broadcast/CDN or recording/transcoding service.

The embedded Jitsi client automatically reports when a student joins or leaves. A heartbeat keeps current participation visible, and a stale connection is closed automatically in the teacher's attendance roster. Records include join time, accumulated call duration, and join count. This is browser-reported meeting presence, not proctoring or tamper-proof identity verification; students must be signed in and enrolled, and the server issues room JWTs scoped to the specific room.

For a real deployment, set strong unique values for `JITSI_JWT_SECRET`, `JICOFO_AUTH_PASSWORD`, `JVB_AUTH_PASSWORD`, `JIGASI_XMPP_PASSWORD`, `JIBRI_RECORDER_PASSWORD`, and `JIBRI_XMPP_PASSWORD`; use the same `JITSI_JWT_SECRET` in the app and Jitsi services. Set `JITSI_BASE_URL` and `JITSI_PUBLIC_URL` to the browser-reachable HTTPS Jitsi origin, keep `JITSI_DOMAIN=meet.jitsi` for this Compose configuration, and set `JVB_ADVERTISE_IPS` to the server's reachable IP. Publish the app/API and Jitsi behind HTTPS. Allow inbound UDP 10000 for Jitsi media; port 8000 is the local development web port. The included `127.0.0.1` JVB address only works for browsers on the same machine; LAN and internet clients require the host's reachable IP and suitable firewall/NAT rules.

## Authentication and password migration

The browser uses a signed JWT in a `Secure` (in production), `SameSite=Strict`, HttpOnly cookie as its primary API credential. Mutating cookie-authenticated requests require a matching CSRF cookie and request header. The client keeps only the user profile and CSRF token in `sessionStorage`; the server still accepts bearer JWTs as a temporary compatibility path for older clients, but new sign-ins do not return tokens. Sign out is a CSRF-protected POST and clears both cookies. Existing SHA-1 password hashes are verified on successful sign-in and transparently replaced with bcrypt hashes; new and changed passwords use bcrypt.

Sign-in and signup use a shared per-network request limit and a separate limit for repeated failures against the same email address, so a classroom sharing one connection can sign in. Limits use in-memory storage per server process; multi-instance deployments need a shared rate-limit store and an explicitly configured trusted proxy.

People who forget a password can choose **Forgot your password?** on any sign-in page. Reset links expire after 30 minutes, are stored as hashes, can only be used once, and resetting a password signs out existing sessions. Responses do not reveal whether an email address has an account; requests are rate-limited and each account can receive at most one link per minute. In local development, the link is printed to the server terminal. For production, configure `APP_BASE_URL` to the public HTTPS app origin and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `MAIL_FROM`, and (when required by the provider) `SMTP_USER` and `SMTP_PASS`. Password recovery stays unavailable in production until valid email settings are present. Keep SMTP credentials in deployment secrets, not source control.

## Profiles and contact details

Signup and profile editing support an optional phone number and a short introduction (up to 500 characters). Phone numbers are returned only when the signed-in user views their own profile; introductions are visible to signed-in users viewing a profile. Existing accounts without these fields remain valid.

## TypeScript progression

Strict TypeScript is enabled for the shared Zod request contracts first. Existing JSX and server modules remain JavaScript while they are converted in small, independently type-checked slices.

Vite and its React plugin support React 18 and 19. React 17 is retained for this first migration stage because the current Material-UI 4 component APIs declare React 16/17 compatibility; upgrading React before migrating those components would introduce avoidable peer and runtime risk.
