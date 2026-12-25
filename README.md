# MERN Classroom

A classroom application for educators to create, edit, and publish courses with lessons, and for students to enroll and track lesson progress. The existing React, Express, and MongoDB feature set is retained while the tooling and server foundations are modernized incrementally.

## Requirements

- Node.js 18 or newer (Node.js 20 is recommended)
- Yarn 1.22
- MongoDB 6 or newer, or Docker Compose

## Local development

1. Install dependencies with `yarn install`.
2. Copy `.env.example` to `.env` and set `JWT_SECRET` to a unique random value.
3. Start MongoDB locally, then run `yarn dev`.
4. Open <http://localhost:5173>. The Vite development server proxies API and authentication requests to Express on port 3000.

`yarn dev:client` and `yarn dev:server` can also be started in separate terminals. `yarn development` remains as a compatibility alias.

## Docker Compose

Run `docker compose up --build` to start the application and MongoDB. The client is available on port 5173 and the API on port 3000. MongoDB data is persisted in the `mongo-data` volume. The Compose default JWT secret is for local development only; provide a strong `JWT_SECRET` for any shared or deployed environment.

## Build and tests

- `yarn build` creates the Vite client bundle and transpiles the server.
- `yarn test` runs Vitest, React Testing Library, and Supertest checks.
- `yarn test:watch` runs Vitest in watch mode.
- `yarn typecheck` checks the strict TypeScript shared contracts.
- `yarn start` starts the production server after `yarn build`; set `NODE_ENV=production`, `MONGODB_URI`, and `JWT_SECRET`.

The Express production server serves the built SPA and API from one origin. Production startup fails if `JWT_SECRET` is missing.

## Admin study oversight and teacher roles

Create the account that should administer the classroom, then set `ADMIN_USER_ID` to that account's MongoDB `_id` (a 24-character ObjectId) in `.env`. For a local MongoDB shell, retrieve it with `db.users.findOne({ email: "admin@example.com" }, { _id: 1 })`. Sign out and back in after setting the value. That account receives access to `/admin`, where it can review users, course enrollment, lesson completion progress, and completion dates, and grant or revoke teacher status. Admin access is checked against the immutable user ID on every protected API request, so changing an account email cannot grant admin rights. Set the same variable in your deployment environment or Docker Compose `.env`.

Public signup creates student accounts only. Users cannot assign themselves teacher status through profile editing; only the configured administrator can change teacher roles. Teachers can manage and monitor only courses they own.

## Separate teacher and student sign-in

Accounts have one effective role: admin (the configured `ADMIN_USER_ID`), teacher (the existing `educator: true` flag), or student. Existing accounts retain their current role when first upgraded; public signup creates student accounts. The old `educator` field remains as a compatibility representation, and admin changes that field only through the protected role-management endpoint.

Use `/student/signin` for learners, `/teacher/signin` for teachers, and `/admin/signin` for the configured administrator. These have separate titles and post-login destinations; the server checks the authenticated account role against the selected portal. `/signin` remains as a student-sign-in compatibility path. Teachers cannot enroll in or submit work for courses, and students cannot create or manage courses. Protected APIs read the account's current role from MongoDB, so role changes take effect without waiting for an old JWT to expire. Sign out and back in to refresh the displayed role and navigation after an admin role change.

## Course resources and assessments

Teachers can attach links, documents, and direct video URLs to lessons, then add course resources and activities from the course page. Activities support multiple-choice quizzes and exams (automatically scored) and free-response assignments (reviewed and graded by the course teacher). Students access activities from their enrolled course, can update an ungraded submission, and see scores or teacher feedback. Deadlines are optional; submissions after a deadline and updates after grading are rejected. Video resources should be direct HTTPS media URLs; use a shareable link for hosted videos that do not expose a playable media URL.

## Authentication and password migration

The client still receives a bearer JWT and stores it in `sessionStorage` to avoid breaking existing sign-in and API flows. The legacy `t` cookie is now HttpOnly, but bearer headers remain the active API authentication mechanism. Existing SHA-1 password hashes are verified on successful sign-in and transparently replaced with bcrypt hashes; new and changed passwords use bcrypt.

Moving the active session to HttpOnly cookies is intentionally a separate migration because it changes every authenticated client request. The safe follow-up sequence is: add cookie authentication alongside bearer authentication; add CSRF protection and cookie-aware API calls; roll out the client and verify adoption; then stop returning/storing bearer tokens and remove bearer acceptance in a later release. Keep a rollback window before removing legacy-token support.

## TypeScript progression

Strict TypeScript is enabled for the shared Zod request contracts first. Existing JSX and server modules remain JavaScript while they are converted in small, independently type-checked slices.

Vite and its React plugin support React 18 and 19. React 17 is retained for this first migration stage because the current Material-UI 4 component APIs declare React 16/17 compatibility; upgrading React before migrating those components would introduce avoidable peer and runtime risk.
