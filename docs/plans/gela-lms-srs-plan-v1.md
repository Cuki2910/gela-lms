# GELA LMS — SRS-based Master Plan (thay thế toàn bộ plan cũ)

## Current product decision — 2026-08-01

- GELA is implemented as a single organization. Campus/unit remains the organizational and RBAC boundary.
- Homeroom remains operational core for roster transfer, capacity, attendance, and timetable. Its identity is unique by `(campusId, name)`.
- Academic period, subject, grade level, and program catalogs are intentionally removed. Courses retain `campusId` only; homerooms retain campus/name and operational fields only.
- Earlier sections claiming M04 catalog CRUD or course catalog foreign keys are historical and no longer implementation requirements. They must not be cited as completed evidence.
- Program authorization scope is removed. Supported scopes are system, organization, category, course, class, group, and user.
- Archived courses support restore and separately authorized permanent deletion through `course.delete`, exact-title confirmation, audit, scoped RBAC cleanup, cascade deletion, cache invalidation, and reference-counted private-file cleanup.
- Database migration/synchronization is deliberately excluded from this change set and must be performed only through a separately approved operational procedure.

### Grade import correction - 2026-08-03

- CSV grade imports now accept assignment activities only and write to the canonical assignment record (`submissions`) with `status: graded`, score, feedback, grader, and grading time.
- Quiz scores remain derived exclusively from submitted quiz attempts, preserving their configured `highest`, `latest`, or `average` grading rule.
- The unused `grade_categories`, `grade_items`, and `grades` schema definitions and their write path are removed. Existing database tables are intentionally not dropped by this change; that remains a separately approved operational migration.

## Context
User yêu cầu xóa bỏ 2 plan cũ (`gela-lms-rebuild-plan-v2.md`, `gela-lms-production-align-fix-plan-v3.md`) và thay bằng 1 plan mới duy nhất, bám sát `docs/requirement/SRS_He_thong_LMS_GELA_v1.0.docx` (14 module M01-M14, ~90 FR codes tagged P0/P1/P2, 94 business rules). Đây là plan sống — cập nhật realtime khi từng phần được implement — và là nguồn duy nhất được import vào `AGENTS.md`.

**Quyết định scope đã chốt với user:**
1. **Single-org GELA thực tế** — map FR vào kiến trúc single-tenant hiện có. Loại bỏ khỏi scope: multi-org/tenant table, SSO/SIS integration, MFA hardware/passkey, hạ tầng scale 50,000 user/10,000 concurrent, virtual-classroom multi-vendor abstraction phức tạp. Giữ toàn bộ business logic (gradebook, quiz, assignment, attendance, parent portal, audit, communication...) nhưng cho 1 trường (GELA).
2. **Xóa cả 2 plan cũ**, thay import bằng plan này.
3. **Ưu tiên theo P0 trong SRS**, việc nền tảng/dễ trước — trong P0 thì Academic Structure, Attendance, Grade release đi trước Virtual Classroom/integration phức tạp.

**Gap analysis đã xác nhận** (Explore agent, đọc trực tiếp code — không dùng plan cũ làm evidence):

| # | Module | Trạng thái | Việc chính cần làm |
|---|--------|-----------|---------------------|
| M04 | Academic structure (period/program/grade/subject) | **DONE** — period/subject/grade CRUD, course linkage | Nền tảng cho M05/M06/M07 |
| M11 | Attendance | **DONE** — session, record state, revision history, confirm flow | Student/Parent summary wired |
| M02 | RBAC (role/scope) | PARTIAL — multi-role assignment UI, system/course scope, deny precedence, capability guards | Còn class/user-context scope, capability nhạy cảm riêng, API trả 403 và regression tests |
| M03 | User/Class/Parent-link | **DONE** parent-link create/revoke, approval/expiry enforcement | Class derive tá»« M04 scope |
| M10 | Gradebook/grade release | **DONE** release theo activity; canonical source vẫn deferred | Hợp nhất 2 đường khi cần weighted grade |
| M12 | Notification/messaging | **DONE** inbox, grade/absence/message events, optional Resend delivery | Email requires Resend env configuration |
| M08 | Assignment | DONE — private binary storage + download kiểm quyền; local dev/S3-R2 production adapter | Set S3/R2 env trước deploy |
| M13 | Virtual classroom | PARTIAL — provider registry/check, URL policy, schedule, join kiểm quyền/time-window, status flow | API adapter/webhook/recording/attendance vẫn deferred |
| M05/M06/M07/M09 | Course/Enrollment/Calendar/Quiz | EXISTS, đủ nền, cần nối với M04 khi có | Điều chỉnh FK khi M04 ra đời |
| M01 | Auth | PARTIAL — rate-limit, email verification/reset, TOTP MFA, one-time recovery codes, revoke-all, force password change | Còn rate-limit admin-configurable, idle session expiry, audit login/security coverage |
| M14 | Dashboard/report | PARTIAL — KPI active/completion/submission + CSV cho manager/admin | Báo cáo lọc sâu, export theo khóa/lớp để sau khi có nhu cầu |

Kiến trúc nền xác nhận: SQLite/Turso (`@libsql/client`), Drizzle ORM schema-first (không có migrations folder, sync bằng `npx drizzle-kit push` chạy tay), Auth.js v5 Credentials + JWT, `src/proxy.ts` chỉ check cookie tồn tại (không check role — đúng theo khuyến cáo CVE-2025-29927, authorization phải nằm ở Server Action/DAL). Không có org/tenant column ở bất kỳ schema nào — đúng hướng single-org.

## P0 completion audit — active

Các checkbox đợt bên dưới chỉ xác nhận batch ban đầu đã chạy, **không phải** Definition of Done cho toàn bộ P0 trong SRS. Audit trực tiếp SRS cho thấy P0 còn gồm import/export, trạng thái user/enrollment, scope RBAC đầy đủ trong single-org, virtual classroom basic/recording/statistics, report/export core, audit search, health/readiness, archive/restore, API contract và test gates. Không đánh dấu P0 hoàn tất trước khi có evidence theo từng FR.

### Evidence update — July 21, 2026

- `FR-COURSE-001/003/010`: tạo course từ template; clone section/resource/activity/backing assignment-quiz, câu hỏi/đáp án, prerequisite, group mapping, dịch ngày. Copy section sang course khác có quyền nguồn/đích, map hoặc tạo group cùng tên.
- `FR-UX-006` closed for active UI/actions: date input parsing, rendering and reminders now use user locale/timezone; UTC-only export filenames are excluded.
- `NFR-TEST-001`: CI chạy lint, typecheck, P0 guards, build. `check:p0` hiện bao gồm client IP, attendance, export format, live-class validation, TOTP, private storage, CSV import, timetable conflict, quiz completion và timezone conversion.
- `FR-VC-003/004/007`: join/recording kiểm quyền enrollment hoặc parent link, time window, meeting status và recording expiry.

### Evidence update — July 21, 2026 (continuation)

- `FR-UX-006` closed for active UI/actions: date input parsing, rendering and reminders now use user locale/timezone; UTC-only export filenames are excluded.
- `FR-UX-001`: auth routes, navigation, verification/reset emails, course list/create flow, academic selectors, calendar weekdays and event metadata support the stored VI/EN locale. Remaining feature/admin/dashboard body labels still require migration before this FR can close.
- Browser smoke: `/login` returned HTTP 200 with the localized heading and submit control; no page errors.
- Validation: `npm run check:p0`, `npm run lint`, `npm run typecheck`, `git diff --check`; production build artifact refreshed July 21, 2026.
### Current checkpoint — 2026-07-22

- **P0 status:** not complete. The authoritative checklist remains `docs/plans/gela-lms-p0-evidence-matrix.md`; do not close P0 from batch checkmarks alone.
- **FR-QUIZ-009 closed this run**: `quiz_overrides` table created directly in the live DB (scoped raw-SQL create, not a full `drizzle-kit push` — that command also wants to alter unrelated pre-existing `quizzes.random_question_count`/`shuffle_options` columns with a data-loss warning, out of scope, left untouched). Fixed stale assertion in `scripts/check-quiz-controls.mjs` (was asserting the pre-override call signature). Added `scripts/check-quiz-override.mjs` covering individual/group precedence, course-target validation, role guard, audit call, and effective-value consumption in start/save/submit. Wired into `check:p0` chain. `npm run typecheck`, `npm run lint`, `git diff --check`, both guard scripts, and full `npm run check:p0` all pass. Live DB check confirmed individual override takes precedence over a group override for the same user/quiz; test rows cleaned up after.
- **Remaining open P0 gate**: `FR-QUIZ-001` (question bank category/version/tag/owner) still unverified — separate scope, not touched this run.
- **Worktree note:** the worktree already contains broad user changes and many unrelated modified/untracked files. Never reset, clean, or revert them.
- **Note for next session**: a stray `src/server/db/migrations/` directory can get created by running `drizzle-kit generate` in this schema-first (no-migrations) project — delete it if it reappears rather than committing it; the project's actual sync path is manual scoped SQL or a deliberate `drizzle-kit push --force` only after reviewing the diff for unrelated data-loss statements.
### P0 evidence matrix

- Chi ti\u1ebft 147 FR/NFR P0: docs/plans/gela-lms-p0-evidence-matrix.md. Matrix kh\u00f4ng t\u1ef1 \u0111\u00f3ng requirement thi\u1ebfu test/evidence production.

### Explicit open P0 gates

- `FR-UX-001` chưa đạt evidence toàn UI: locale selector, navigation và email auth đã song ngữ; nhãn/nội dung ở các feature page vẫn cần được chuyển sang dictionary VI/EN có kiểm tra.
- `FR-UX-006` closed for active UI/actions: date input parsing, rendering and reminders now use user locale/timezone; UTC-only export filenames are excluded.
- P0 chỉ được đánh dấu hoàn tất sau ma trận evidence FR-by-FR và full `npm run check` + `npm run check:p0` sạch tại trạng thái cuối.

## Trình tự triển khai (P0 nền tảng trước, theo SRS + quyết định user)

Chia thành 5 đợt (mỗi đợt = 1 phiên làm việc Codex riêng, review/verify độc lập trước khi sang đợt kế):

### Đợt 1 — M04 Academic Structure + login rate-limit (nền tảng, độc lập)

- Bảng mới: `academic_periods` (id, name, startDate, endDate, isActive), `subjects` (id, name, code), `grade_levels` (id, name, sortOrder). Bỏ `program`/multi-org khỏi scope (single-org không cần phân cấp chương trình).
- `courses` thêm FK `academicPeriodId`, `subjectId`, `gradeLevelId` (nullable — xác nhận: `courses` hiện chỉ bắt buộc `id`/`title`, seed course không cần 3 FK mới nên không breaking).
- **Phải sửa `createCourseAction` (`src/features/courses/actions.ts:20`) để nhận 3 field mới** — nếu không, mọi course tạo sau Đợt 1 vẫn thiếu academic structure, làm hỏng mục đích của cả batch. Admin UI tối thiểu: CRUD academic period/subject/grade tại `admin/academic/*`.
- **Vì sao trước tiên**: M05/M06/M07 (course, enrollment, calendar) đều cần academic period để lọc theo học kỳ — làm sau sẽ phải retrofit FK vào dữ liệu đã có.
- **Gộp thêm việc độc lập, ưu tiên cao vì là security control**: login rate-limit đơn giản (DB-based counter theo email/IP, không cần Redis). Codex review chỉ ra: đây là control bảo mật độc lập, không nên xếp cuối cùng sau 4 batch business logic — gộp vào đây vì Đợt 1 vốn không phụ thuộc gì.

### Đợt 2 — M11 Attendance (nền tảng, P0, chưa có gì)

- Bảng mới: `attendance_sessions` (id, courseId, date, createdBy). `attendance_records` (id, sessionId, studentId, status: present/absent/late/excused, note, markedBy, markedAt, editHistory as JSON) — **bắt buộc `UNIQUE(sessionId, studentId)`** để đảm bảo đúng 1 status hiện hành/học sinh/session (BR "single-status-per-student"); JSON history chỉ lưu lịch sử sửa, không thay được ràng buộc unique.
- Actions: `takeAttendanceAction`, `updateAttendanceRecordAction`. Lưu ý cách dùng `requireCourseRole` (`src/features/courses/access.ts:11`): helper này xác thực theo enrollment active trong course (teacher/admin bypass), **không tự lấy user hiện tại** — action phải gọi `requireUser()`/`getCurrentUser()` trước rồi truyền vào, đúng pattern các actions khác đang dùng.
- Query: `getAttendanceByCourse`, `getStudentAttendanceSummary` (cho Parent/Student xem).
- UI: `courses/[courseId]/attendance/page.tsx` (teacher điểm danh), hiển thị trong parent-dashboard hiện có.
- BR áp dụng: absence alert chỉ gửi sau khi status confirmed; Parent explain không tự đổi status (cần approve).

### Đợt 3 — M10 Grade Release (KHÔNG đổi canonical source ở batch này)

- Codex review xác nhận: `submissions` không có `gradeItemId`, `grades` không có unique `(gradeItemId, userId)`, và gradebook display hiện tại (`src/features/gradebook/queries.ts:25,59`) đọc trực tiếp từ `quizAttempts`/`submissions.grade`, không đọc `gradebook.grades`. Vì vậy: **hoãn việc "hợp nhất 2 đường chấm điểm thành 1 nguồn" sang 1 batch riêng sau này** (cần backfill data + rewrite toàn bộ display/query path, rủi ro cao nếu làm vội trong batch này).
- Việc thực sự làm ở Đợt 3: thêm cờ `released: boolean` (default false) trực tiếp vào nơi hiện đang là nguồn hiển thị thật — tức `submissions` (assignment) và `quizAttempts` (quiz) — thay vì `gradeItems`/`grades` chưa được dùng. Action `releaseGradeAction` set cờ này, ghi audit.
- **Quyết định rõ trước khi code**: release ở granularity nào — theo từng submission/attempt (mỗi học sinh) hay theo cả activity (cả lớp cùng lúc)? Chọn: **release theo activity/quiz (cả lớp)** — khớp với luồng thực tế "giáo viên chấm xong cả lớp rồi công bố", đơn giản hơn UI/audit. Field `released` đặt ở `activities` hoặc 1 bảng nhỏ mới `activity_grade_release` (activityId, released, releasedAt, releasedBy) — không đụng `gradeItems`/`grades` (đang không được dùng, để dành cho batch hợp nhất sau).
- Historical behavior: Student/Parent only returned grades after the activity was released.
- Update 2026-08-04: Student/Parent now see every completed grading result immediately. The activity release control remains available for its audit and notification workflow, but no longer gates grade visibility.
- Việc hợp nhất `gradebook.grades` thành canonical source: ghi vào mục "Ngoài phạm vi" bên dưới, làm sau khi có nhu cầu thật (vd. cần category-weighted grade thật sự chạy).

### Đợt 4 — M03 Parent-link CRUD + M12 Notification kích hoạt

- Parent-link: thêm `createParentLinkAction`/`revokeParentLinkAction` (admin) vào `admin/links/page.tsx` hiện đang read-only. BR: many-to-many, có `approved` flag, `expiresAt` nullable.
- **Bắt buộc sửa mọi query đọc link** (`src/features/parent/queries.ts:9,28` hiện chỉ lọc theo 2 ID, không check trạng thái) để thêm điều kiện `approved = true AND (expiresAt IS NULL OR expiresAt > now())` — nếu không, link chưa duyệt/đã revoke/hết hạn vẫn cấp quyền xem dữ liệu trẻ, phá vỡ mục đích của chính feature này.
- Notification: viết `features/notifications/{actions,queries}.ts` (chưa tồn tại) để bảng `notifications` hiện có (đang chết) được ghi khi: user.created, grade.released (từ Đợt 3), attendance.absence_confirmed (từ Đợt 2), message received. UI: bell icon đọc `notifications` table, mark-read.
- Email (Resend) cho nhóm "mandatory" theo SRS NTF catalog (absence confirmed, security event) — cài `resend` package, 1 helper `sendEmail()`, dùng ở đúng 2-3 sự kiện mandatory, không làm toàn bộ NTF-001..013 (over-scope cho P0 single-org).

### Đợt 5 — dọn P0 còn lại

- Email verification flow tối thiểu (cột `emailVerified` đã có, chưa dùng) — P1 nếu hết thời gian.
- (Login rate-limit đã chuyển lên Đợt 1.)

**Ngoài phạm vi P0/đợt này** (P1/P2 theo SRS, để sau): M13 Virtual classroom, M14 report/export nâng cao, M08 file upload thật (S3/R2), M09 question bank tách rời quiz, M06 group/team trong course, i18n.

## Apply & Verification (áp dụng cho mọi đợt)
- Tất cả code do `codex:codex-rescue` viết theo rule chuẩn của session.
- Schema mới → assistant tự chạy `npx drizzle-kit push` (cần `.env.local`, không giao Codex).
- `npm run typecheck` sau mỗi đợt.
- Verify sống bằng route debug tạm gọi trực tiếp action mới → query DB xác nhận → xóa route + dữ liệu test — đúng pattern đã dùng ở các đợt trước, `git status --short` phải sạch sau khi xong.
- Mỗi đợt là 1 lần cập nhật lại file plan này (đánh dấu ✅ done ở dòng tương ứng trong bảng gap-analysis) trước khi sang đợt kế — đây là phần "living document" user yêu cầu.

## Tiến độ (cập nhật realtime)

### Cập nhật nộp 2 ngày — 2026-08-04

- Assignment có UI chấm điểm trực tiếp theo từng bài nộp, cho phép sửa điểm/nhận xét và release điểm theo activity.
- `npm run check:p0` chạy toàn bộ P0 guard; browser E2E đã xác minh teacher tạo bài văn bản + tệp, student nộp, teacher chấm/release, student xem điểm/nhận xét, không có lỗi console.
- Rubric, chấm hàng loạt, extension/reopen và submission version history vẫn là `Chờ đối soát` theo quyết định phạm vi deadline, không được xem là hoàn tất.

- [x] Đợt 1 — M04 Academic Structure + login rate-limit
- [x] Đợt 2 — M11 Attendance
- [x] Đợt 3 — M10 Grade Release
- [x] Đợt 4 — M03 Parent-link CRUD + M12 Notification
- [x] Đợt 5 — M01 Auth vá nhỏ
- [x] P1 nền — M14 CSV tổng quan admin/manager
- [x] P1 nền — M13 lịch lớp trực tuyến, join kiểm quyền/time-window
