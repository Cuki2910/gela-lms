# GELA LMS Production-Align Fix Plan v3

## Summary

- Scope: align current LMS implementation with production auth and authorization expectations.
- Main move: replace custom `gela_session` signed cookie auth with Auth.js v5 Credentials + JWT sessions.
- Main safety fix: centralize ownership and authorization checks at Server Action/DAL seams.
- Keep assignment upload as validated metadata-only mock.
- Preserve current UI/routes; no redesign, no schema expansion unless required.

## Non-Goals

- No PostgreSQL/Redis/S3 migration in this pass.
- No real email provider or real file storage.
- No new auth adapter/session tables.
- No broad refactor of existing course/gradebook/parent query optimizations.

## Next.js 16 Constraints

- Use `src/proxy.ts`, not `src/app/proxy.ts`.
- `proxy.ts` is only for optimistic redirects.
- Authorization must live in Server Actions and DAL/query helpers.
- Do not rely on layouts or proxy as the only protection for private data.

## Auth.js Wiring

- Add Auth.js v5 config with Credentials provider.
- Set `session.strategy = "jwt"`.
- Set `pages.signIn = "/login"`.
- Add `/api/auth/[...nextauth]` route handler.
- `authorize()` accepts username/email + password.
- `authorize()` rejects missing, deleted, inactive, suspended, or bad-password users.
- JWT callback stores only stable server-needed fields: `user.id`, `user.roleId`.
- Session callback exposes `Session.user.id` and `Session.user.roleId`.
- Do not expose `status` in the client session; reload user server-side instead.
- Add NextAuth type augmentation for `Session.user.id` and `roleId`.

## Auth Facade

- Refactor `src/server/auth/session.ts` into a compatibility facade.
- Keep public exports:
  - `getCurrentUser`
  - `requireUser`
  - `requireRole`
  - `hasRole`
- Implement via Auth.js `auth()`.
- Wrap DB-backed current-user lookup in `cache()` for per-render dedupe.
- `getCurrentUser()` reloads the DB user by session id.
- `getCurrentUser()` rejects deleted/inactive/suspended users even if JWT exists.
- Delete custom `seal`, `unseal`, `createSession`, and `destroySession` logic.

## Auth Actions

- `loginAction` calls Auth.js `signIn("credentials", ...)`.
- Pick one behavior and keep it consistent:
  - redirect success/failure through Auth.js, or
  - catch `CredentialsSignin` and return form state.
- `logoutAction` calls Auth.js `signOut({ redirectTo: "/login" })`.
- Forgot/reset password keep current DB token table.
- Remove reset-token console logging in production.
- Dev-only reset-token logging allowed only behind `NODE_ENV !== "production"` with an explicit dev-only comment.
- Password validation stays minimal: length >= 6.

## Proxy

- Add `src/proxy.ts`.
- Redirect unauthenticated dashboard routes to `/login`.
- Redirect authenticated `/login` to `/`.
- Do not run DB queries in proxy.
- Do not put role, course, parent, quiz, or ownership authorization in proxy.

## Authorization Helpers

- Prefer a small, deep helper surface over many pass-through helpers.
- Add course access helper module near course DAL/query code.
- Preferred interface:
  - `requireCourseRole(userId, courseId, allowedRoles): Promise<void>`
  - `requireCourseAccess(userId, courseId): Promise<void>`
  - optional aliases only when they reduce repeated caller logic.
- `requireCourseAccess` allows active student/teacher enrollment or admin.
- `requireCourseRole` allows matching active course role or admin.

## Quiz Fixes

- `saveQuizResponses(attemptId, responses)` must call `requireUser()`.
- Fetch attempt by `attemptId + user.id + in_progress`.
- Reject missing, submitted, graded, abandoned, or other-user attempts.
- Fetch allowed question ids for the attempt quiz.
- Reject any response whose `questionId` is not in the attempt quiz.
- Upsert only validated responses.
- `submitQuizAttempt(attemptId)` uses the same ownership/status check.
- `getAttemptDetails` must either accept `userId` and check ownership, or be private to checked wrappers.
- User-facing quiz pages must not call raw attempt lookup by id.

## Course Fixes

- `addSectionAction` and `addActivityAction` require teacher enrollment/admin for the target course.
- Do not allow global teacher role alone to mutate any course.
- `enrollAction` only enrolls visible/published courses.
- Duplicate enrollment check uses `userId + courseId`.
- Enrollment writes must preserve existing uniqueness behavior.

## Assignment Fixes

- `submitAssignment` checks current user is actively enrolled in the assignment course.
- Validate mock files before writing:
  - max count
  - max size
  - MIME allowlist from assignment config when present
- Keep storing metadata only.
- Add/keep `ponytail:` comment: real storage replaces this path when S3/R2 lands.

## Lesson Fixes

- `completeActivity` checks current user can access the activity course before writing completion.
- Avoid completion writes for inaccessible, hidden, or unrelated activities.

## Parent And Calendar Fixes

- `getStudentReportCard(parentId, studentId)` verifies approved parent-student link before returning data.
- Parent pages supply `parentId` from `requireUser()`.
- Calendar queries become user-scoped.
- Replace global parent calendar usage with `getCalendarEventsForUser(userId)` or child-course-scoped equivalent.
- Parent views must not receive unrelated global/course events.

## Public Interfaces

- `src/server/auth/session.ts` keeps existing public functions.
- New/adjusted helper interfaces:
  - `requireCourseRole(userId: string, courseId: string, allowedRoles: string[]): Promise<void>`
  - `requireCourseAccess(userId: string, courseId: string): Promise<void>`
  - `getCalendarEventsForUser(userId: string): Promise<CalendarEventDto[]>`
  - `getStudentReportCard(parentId: string, studentId: string): Promise<StudentReportCardDto>`
- Server Actions keep existing external names unless the caller must pass scoped identity from `requireUser()`.

## Implementation Order

1. Add Auth.js config, route handler, type augmentation.
2. Convert `src/server/auth/session.ts` facade to Auth.js.
3. Update login/logout actions.
4. Add `src/proxy.ts` redirects.
5. Fix quiz attempt ownership and question whitelist.
6. Add course access helpers and wire course mutations.
7. Wire assignment and lesson access checks.
8. Scope parent report card and calendar queries.
9. Remove production reset-token logging.
10. Run verification.

## Test Plan

- Run `npm run lint`.
- Run `npm run typecheck`.
- Run `npm run build`.
- Add one small assert-style or minimal test for pure authorization helper logic only if it can run without new framework setup.
- Manual scenarios:
  - valid login/logout works
  - invalid login returns the chosen error behavior
  - inactive/suspended user cannot log in
  - student cannot submit another student's quiz attempt by id
  - quiz response with foreign `questionId` is rejected
  - teacher cannot add section/activity to another teacher's course
  - parent cannot open report card for unlinked student
  - assignment rejects oversized/disallowed mock files
  - existing dashboard pages load with seeded demo accounts

## Assumptions

- Auth.js Credentials + JWT sessions are enough for this pass.
- SQLite/libsql current DB shape stays.
- Existing dirty query optimizations in `courses`, `gradebook`, and `parent` are user-owned; edit around them.
- If Auth.js v5 behavior differs from memory, read installed package/docs before coding.
