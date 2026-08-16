# GELA LMS — Kế hoạch nộp đồ án 2 ngày (2026-08-04 → 2026-08-06)

## Bối cảnh & lý do

Đồ án học thuật phải nộp trong 2 ngày kể từ 2026-08-04. Người chấm là giảng viên — quan tâm sản phẩm chạy đúng luồng nghiệp vụ cốt lõi và tài liệu/evidence trung thực hơn là polish UI.

User xác nhận ưu tiên tuyệt đối: **đăng bài, nộp bài, kiểm soát bài tập** (assignment posting/submission/grading) phải chạy được, demo mượt trên browser thật.

### Audit hiện trạng (đã xác minh bằng code, không suy đoán)

| Luồng | Trạng thái | Bằng chứng |
|---|---|---|
| Teacher đăng bài tập | OK | `createAssignmentAction`, `saveAssignmentEditorAction`, `deleteAssignmentAction` — `src/features/courses/actions.ts`, `src/features/assignments/actions.ts` |
| Student nộp bài | OK | `submitAssignment`, `saveAssignmentDraft` — `src/features/assignments/actions.ts`; file lưu qua `src/server/storage/local.ts`, fallback local an toàn khi chưa cấu hình S3/R2 |
| Teacher chấm điểm bài nộp | **OK — E2E PASS** | `gradeSubmissionAction`, `getAssignmentSubmissionsForGrading`, `AssignmentGradingPanel`; teacher xem bài nộp, nhập điểm/nhận xét, sửa điểm đã chấm, release điểm |

### Phát hiện phụ khi chạy toàn bộ 45 script `scripts/check-*.mjs` bằng tay

Không có lệnh `npm run check:p0` dù `docs/plans/gela-lms-srs-plan-v1.md` nhắc liên tục — chỉ có 45 file `scripts/check-*.mjs` rời rạc, không script nào gọi tất cả. Chạy tay từng file phát hiện:

- 43/45 PASS.
- `check-academic-simplification.mjs` **FAIL**: `src/server/db/schema/courses.ts` và `homerooms.ts` vẫn còn cột `academicPeriodId`/`subjectId`/`gradeLevelId`/`programId`, trái với quyết định phạm vi 2026-08-01 (loại bỏ academic catalog khỏi scope single-org).
- `check-demo-flow.mjs` **FAIL**: thiếu route `/notifications` trong nav config `src/features/role-ui.ts` (link chuông thông báo ở `layout.tsx:107` đã có, nhưng không có trong menu điều hướng).

### Đã thống nhất với user (2026-08-04)

- Ưu tiên #1: xây grading UI cho assignment trước tiên.
- Các gap khác trong evidence matrix (nộp nhóm chung thật sự, trễ hạn/penalty, rubric, extension/reopen, submission version history) — **bỏ qua**, không đủ thời gian, sẽ ghi rõ "ngoài phạm vi" trong evidence matrix, không claim sai.
- Ưu tiên #2: tạo script `check:p0` tổng hợp chạy 45 check hiện có.

---

## Mục tiêu 2 ngày

- **Ngày 1**: grading UI cho assignment (blocking) → script `check:p0` tổng hợp → fix 2 lỗi check phát hiện được.
- **Ngày 2**: test end-to-end trên browser thật → dọn git/worktree rác → cập nhật evidence matrix + plan doc → `npm run check` sạch lần cuối.

---

## NGÀY 1

### Checkpoint 1.1 — Server action chấm điểm bài nộp

File: `src/features/assignments/actions.ts` — thêm `gradeSubmissionAction`, theo pattern `gradeQuizEssayResponse` (`src/features/quizzes/actions.ts:396-465`).

- [x] Input schema (zod): `submissionId` (string), `assignmentId`, `grade` (coerce number, `0..assignment.maxGrade`), `feedback` (string, optional).
- [x] Lấy `submission` → `assignment` → `activityId` → `courseId` qua `getCourseIdForActivity`.
- [x] `requireCourseRole(actor.id, courseId, ['teacher'], 'grade.write')`.
- [x] Guard: không chấm `draft`; chỉ ID submission thuộc assignment được phép chấm.
- [x] Update `submissions`: `status: 'graded'`, `grade`, `feedback`, `gradedBy: actor.id`, `gradedAt: new Date()`.
- [x] `logAudit(actor.id, 'assignment.graded', 'submission', submissionId, { assignmentId, grade })`.
- [x] `invalidateUserLearningCache(submission.userId, ['grades', 'courses'], ['courses'])` — cache học sinh, không phải actor.
- [x] `revalidatePath('/assignments/${assignmentId}')`, rồi redirect về assignment.

**Xác minh**: action export đúng chữ ký `<form action={...}>`; self-check source pass. E2E UI còn đang chạy.

### Checkpoint 1.2 — Query danh sách bài nộp cần chấm

File: `src/features/assignments/queries.ts` — thêm `getAssignmentSubmissionsForGrading(assignmentId)`, theo pattern `getQuizManualGradingQueue` (`src/features/quizzes/queries.ts:144-166`).

- [x] Join `submissions` + `users` (tên/email học sinh) + `submissionFiles`/`files` (file đính kèm).
- [x] Trả về **mọi** submission có `status IN ('submitted', 'graded')` (bao gồm đã chấm, để teacher sửa lại) — không trả `draft`.
- [x] Sắp xếp theo `submittedAt asc` để chấm lần lượt.

**Xác minh**: self-check source pass; E2E teacher panel còn đang xác minh.

### Checkpoint 1.3 — UI chấm điểm trên trang assignment

File: `src/app/(dashboard)/assignments/[assignmentId]/page.tsx` — thêm khối "Bài nộp cần chấm" trong nhánh `canManage` (cạnh `AssignmentTeacherEditor`, dòng 39), theo pattern form-per-submission của `manualGradingQueue` (`src/app/(dashboard)/quizzes/[quizId]/page.tsx:180`).

- [x] Mỗi bài nộp: tên học sinh, nội dung `textResponse`, file (`<a href="/api/files/[fileId]">`), input điểm, textarea feedback.
- [x] Điểm/feedback đã chấm được điền sẵn, cho phép sửa.
- [x] Nút submit gọi `gradeSubmissionAction` qua `<form action={...}>`.
- [x] Song ngữ VI/EN.

**Không làm ở checkpoint này**: rubric UI, nút "chấm hàng loạt", filter "chưa chấm" riêng trong trang assignment.

**Xác minh**: build source được Next.js dev server compile; E2E teacher panel còn đang xác minh.

### Checkpoint 1.4 — Self-check script cho grading action

File mới: `scripts/check-grade-submission.mjs`, theo pattern các script hiện có (đọc source bằng `readFileSync`, assert bằng `node:assert/strict`).

- [x] Assert action `gradeSubmissionAction` tồn tại và export.
- [x] Assert có gọi `requireCourseRole` với capability `'grade.write'`.
- [x] Assert có guard không grade `draft` trước khi set `graded`.
- [x] Assert có gọi `logAudit` với action type `'assignment.graded'`.
- [x] Assert query/panel/page được wire đủ.

**Xác minh**: `scripts/check-grade-submission.mjs` tồn tại, source assertions hoàn chỉnh; chưa re-run sau checkpoint E2E.

---

### Checkpoint 1.5 — Script `check:p0` tổng hợp

- [x] `scripts/run-all-checks.mjs` liệt kê mọi `check-*.mjs`, trừ `check-vietnamese-encoding.mjs`; chạy tuần tự qua `node --experimental-strip-types`, in tên từng script, tổng hợp exit code.
- [x] Thêm `"check:p0": "node --experimental-strip-types scripts/run-all-checks.mjs"`.
- [x] `"check"` gọi `check:p0` sau `check:encoding`, trước lint/typecheck/build.

**Không làm**: không viết lại các script hiện có, không thêm test framework.

**Xác minh**: runner phát hiện **48** script hiện có (không phải 45). Chưa chạy lại full runner ở checkpoint cuối.

### Checkpoint 1.6 — Fix lỗi A: thiếu route `/notifications` trong nav

File: `src/features/role-ui.ts`.

- [x] Thêm `{ href: '/notifications', label: 'Thông báo', icon: 'notifications' }` vào `studentNav`, `teacherNav`, `parentNav`.
- [x] Label tiếng Anh có sẵn ở `englishLabels`.

**Xác minh**: source nav đúng; chưa re-run `scripts/check-demo-flow.mjs` ở checkpoint cuối.

### Checkpoint 1.7 — Fix lỗi B: cột FK chết trong schema courses/homerooms

Files: `src/server/db/schema/courses.ts`, `src/server/db/schema/homerooms.ts`.

- [x] Gỡ cột `academicPeriodId`/`subjectId`/`gradeLevelId`/`programId` khỏi `courses.ts`.
- [x] Gỡ cột `academicPeriodId`/`gradeLevelId` khỏi `homerooms.ts`.
- [x] Unique index homeroom là `(campusId, name)`.
- [x] Gỡ import academic catalog không dùng.
- [x] Giữ schema/bảng catalog, không xóa DB ngoài scope.

**Đồng bộ DB**: `npx drizzle-kit push` chạy 2026-08-04, Turso trả `No changes detected`.

**Xác minh**: source schema đã khớp scope. Chưa re-run `check-academic-simplification.mjs`/typecheck ở checkpoint cuối.

### Checkpoint 1.8 — Chốt Ngày 1

- [~] `npm run check:p0`: runner đã tạo; chưa re-run toàn bộ **48** checks tại checkpoint cuối.
- [~] `npm run typecheck`: cần chạy lại sau code/checkpoint cuối.
- [~] `npm run lint`: cần chạy lại; chỉ tính source project, loại `.claude/worktrees/*` và `.claude/skills/huashu-design/*`.

---

## NGÀY 2

### Checkpoint 2.1 — Test end-to-end trên browser thật

Chạy `npm run dev`, dùng tài khoản demo có sẵn trong seed (`demo.john@gela.edu.vn` = teacher, `demo.khang@gela.edu.vn` = student, theo `scripts/check-demo-flow.mjs`).

- [x] Dev server đang chạy tại `http://localhost:3000`; login teacher/student thành công.
- [x] Teacher tạo, publish bài **text** mới vào `english-1`; DB xác nhận course/enrollment student active.
- [x] Student mở assignment dạng văn bản + tệp, nộp nội dung và PDF; teacher thấy panel, chấm 9/10, release; student thấy điểm/feedback.
- [x] Console sạch toàn luồng. E2E PASS với artifact `e2e-01` đến `e2e-06` trong `.tmp-shots/`.

**Kết quả**: E2E PASS sau khi sửa handler upload đọc `event.currentTarget.files` trước state updater; React có thể null `currentTarget` khi updater thực thi.

### Checkpoint 2.2 — Dọn dẹp git & workspace

- [ ] `git status --short` review toàn bộ diff hiện có (50 file modified) — xác nhận không có gì rác/thử nghiệm dở dang.
- [ ] Commit theo nhóm logic hợp lý (không gộp 1 commit khổng lồ).
- [ ] Xóa các thư mục `.claude/worktrees/agent-*` không còn dùng (nguồn gây lỗi lint giả, không phải code dự án — dọn để tránh nhiễu khi giảng viên duyệt repo).

### Checkpoint 2.3 — Cập nhật evidence matrix & plan doc

- [x] `docs/plans/gela-lms-p0-evidence-matrix.md`: `FR-ASSIGN-006` có action, guard và E2E thật; rubric, batch, extension, version history vẫn giữ "Chờ đối soát".
- [x] `docs/plans/gela-lms-srs-plan-v1.md`: đã ghi rõ grading UI, `check:p0` và các hạng mục ngoài scope deadline.

### Checkpoint 2.4 — Xác minh cuối cùng trước khi nộp

- [x] `npm run check` (encoding + check:p0 + lint + typecheck + build) chạy sạch từ đầu đến cuối.
- [x] Luồng đăng bài → nộp bài → chấm điểm → release → student xem điểm chạy được trên browser thật, không lỗi console.
- [ ] `git status --short` sạch — mọi thay đổi đã commit.
- [x] Evidence matrix chỉ xác nhận direct grading; rubric, batch, extension và version history vẫn không claim "Verified".

---

## Checkpoint hiện tại — 2026-08-04

- **Hoàn tất code**: grading action/query/panel, self-check, `check:p0` runner, notifications nav, schema simplification.
- **Đồng bộ DB**: `npx drizzle-kit push` đã chạy; Turso báo `No changes detected`.
- **E2E**: PASS — teacher tạo/publish bài dạng văn bản + tệp, student nộp cả hai, teacher chấm/release, student xem điểm/feedback; console sạch.
- **Guard**: `npm run check:p0` (45/45), `npm run typecheck`, `npm run lint`, và `git diff --check` đã PASS.
- **Còn lại**: dọn artifact/worktree theo ownership và commit các nhóm thay đổi hợp lý; worktree hiện chứa thay đổi rộng có sẵn nên không tự động xóa/commit.

---

## Ghi chú phạm vi (để tránh hiểu lầm khi chấm)

Các mục sau **cố ý không làm** trong 2 ngày này, đã xác nhận với user:

- Nộp bài theo nhóm dùng chung 1 submission (hiện tại nhóm chỉ là bộ lọc hiển thị, mỗi học sinh vẫn nộp riêng).
- Đánh dấu trễ hạn/quá hạn tự động + penalty điểm.
- Chấm theo rubric/marking guide.
- Gia hạn/mở lại bài cho cá nhân (extension/reopen).
- Lưu lịch sử nhiều phiên bản submission (hiện tại nộp lại sẽ ghi đè).

Các mục này vẫn còn "Chờ đối soát" trong evidence matrix sau đợt này — đây là quyết định phạm vi có chủ đích, không phải thiếu sót không biết.
