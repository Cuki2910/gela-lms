# GELA LMS — Full Rebuild Plan (v2 — Post-Critique)

## Context

Dự án hiện tại là clone giao diện trang login của GELA Education LMS (Moodle-based). User yêu cầu **rebuild thành một LMS hoạt động thật** với đầy đủ tính năng.

**Yêu cầu:**
- Full roles: Student, Teacher, Admin, Manager, Parent
- Scale: 1000+ users (PostgreSQL + Redis + CDN)
- Features: Course + Quiz + Assignment + Video/File + Chat/Notification + Forum
- Deploy: Portable (quyết định sau)

**Scope reality check:** Đây là dự án enterprise-scale, ~60-100 files code, ~30 database tables, 12-16 weeks nếu full-time 1 developer. Plan chia thành **MVP (Phase 0-5, ~6 weeks)** và **Full Product (Phase 6-12, +6 weeks)**.

---

## Phase 0: Architecture & Foundation (Week 1)

### 0.1 Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| **Framework** | Next.js 16 (App Router) | Đã có, RSC + Server Actions |
| **UI** | shadcn/ui + Tailwind v4 | Đã có, component library production-ready |
| **Database** | PostgreSQL 16 | 1000+ users, complex queries, full-text search, JSONB |
| **ORM** | Drizzle ORM | Type-safe, SQL-first, nhẹ hơn Prisma, cold start tốt |
| **Auth** | Auth.js v5 | Credential provider, JWT sessions, RBAC via callbacks |
| **File Storage** | S3-compatible (Cloudflare R2) | Video + docs, presigned URLs, cheap egress |
| **Realtime** | SSE (notifications) + WebSocket (chat) | SSE đủ cho 1000 users notifications; WS cho bidirectional chat |
| **Cache** | Redis (Upstash) | Quiz timer state, session cache, rate limiting |
| **Email** | Resend | Transactional emails (password reset, grade notification) |
| **Search** | PostgreSQL `tsvector` + GIN index | Đủ cho 1000 users, không cần Elasticsearch |
| **Rich Text** | Tiptap v3 | React-native, extensible, `'use client'` component |
| **Validation** | Zod | Schema validation cho Server Actions |
| **Date** | date-fns | Lightweight date manipulation |
| **File Upload UI** | react-dropzone | Drag-drop file upload |

### 0.2 Critical Next.js 16 Breaking Changes

⚠️ **`middleware.ts` → `proxy.ts`**: Next.js 16 renamed middleware to proxy. Must use `src/app/proxy.ts` with `export function proxy()`. Edge Runtime NOT supported — runs on Node.js only. Auth checks **MUST NOT** live only in proxy — verify auth in Server Actions + Data Access Layer too (CVE-2025-29927).

### 0.3 Security Architecture (Data Access Layer Pattern)

```
Client → Server Action → Zod Validation → Auth Check → Data Access Layer → Database
                                              ↓
                                     Return minimal DTO
                                     (never raw DB rows)
```

**Rules:**
1. Every Server Action validates input with Zod
2. Every Server Action checks `auth()` and role
3. Data Access Layer (`src/lib/dal/`) owns ALL database queries
4. DAL functions verify **ownership** (not just auth) — "is this user enrolled in this course?"
5. DAL returns DTOs, never raw Drizzle rows
6. `proxy.ts` only handles redirects (unauthenticated → login), NOT authorization

### 0.4 Database Schema Design (~30 tables)

```sql
── Users & Auth ──────────────────────────────────────────
users
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid()
  email           VARCHAR(255) UNIQUE NOT NULL
  password_hash   VARCHAR(255) NOT NULL
  first_name      VARCHAR(100) NOT NULL
  last_name       VARCHAR(100) NOT NULL
  avatar_url      VARCHAR(500)
  phone           VARCHAR(20)
  status          ENUM('active','suspended','pending') DEFAULT 'active'
  email_verified  BOOLEAN DEFAULT false
  last_login_at   TIMESTAMPTZ
  created_at      TIMESTAMPTZ DEFAULT NOW()
  updated_at      TIMESTAMPTZ DEFAULT NOW()
  deleted_at      TIMESTAMPTZ  -- soft delete

sessions          -- Auth.js managed (JWT preferred, but DB fallback)
  id, session_token, user_id, expires

password_resets
  id, user_id, token_hash, expires_at, used_at

audit_log         -- Track important actions
  id, user_id, action, entity_type, entity_id, metadata JSONB, ip_address, created_at

── Roles & Permissions (RBAC) ─────────────────────────────
roles
  id, name UNIQUE, description
  -- Seed: student, teacher, admin, manager, parent

permissions
  id, name UNIQUE, description
  -- e.g.: 'course:create', 'course:edit', 'course:delete',
  --       'quiz:create', 'quiz:grade', 'user:manage',
  --       'enrollment:approve', 'grade:view_all'

role_permissions
  role_id FK, permission_id FK, UNIQUE(role_id, permission_id)

user_roles
  id, user_id FK, role_id FK, 
  context_type ENUM('system','course') DEFAULT 'system',
  context_id   INTEGER  -- NULL for system, course_id for course-level
  UNIQUE(user_id, role_id, context_type, context_id)

── Courses ────────────────────────────────────────────────
categories
  id, name, slug UNIQUE, parent_id FK(self), description, sort_order,
  created_at, updated_at

courses
  id, category_id FK, title, slug UNIQUE, short_name VARCHAR(20) UNIQUE,
  description TEXT, cover_image_url, 
  status ENUM('draft','published','archived') DEFAULT 'draft',
  visibility ENUM('public','enrolled_only','hidden') DEFAULT 'enrolled_only',
  start_date DATE, end_date DATE,
  max_students INTEGER,
  enable_completion BOOLEAN DEFAULT true,
  created_by FK(users), created_at, updated_at, deleted_at

course_sections
  id, course_id FK, title, summary TEXT, sort_order INTEGER,
  visible BOOLEAN DEFAULT true,
  unlock_date TIMESTAMPTZ  -- conditional availability
  prerequisite_section_id FK(self)  -- must complete prev section first

enrollments
  id, user_id FK, course_id FK, 
  role ENUM('student','teacher','teaching_assistant') DEFAULT 'student',
  status ENUM('active','pending','completed','suspended') DEFAULT 'active',
  enrolled_at, completed_at, 
  enrolled_by FK(users)  -- who enrolled this user
  UNIQUE(user_id, course_id)

── Activities (polymorphic content in sections) ───────────
activities
  id, section_id FK, 
  type ENUM('lesson','quiz','assignment','forum','resource','url') NOT NULL,
  title, description TEXT, sort_order INTEGER,
  visible BOOLEAN DEFAULT true,
  completion_type ENUM('manual','view','submit','grade','pass') DEFAULT 'manual',
  completion_threshold DECIMAL  -- min grade to "pass"
  available_from TIMESTAMPTZ, available_until TIMESTAMPTZ,
  created_at, updated_at

activity_completion
  id, user_id FK, activity_id FK, 
  status ENUM('incomplete','complete','complete_pass','complete_fail'),
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, activity_id)

── Lessons ────────────────────────────────────────────────
lessons
  id, activity_id FK UNIQUE,
  content_html TEXT,
  video_url VARCHAR(500),        -- external URL (YouTube/Vimeo embed) or S3 key
  video_duration INTEGER,        -- seconds
  estimated_time INTEGER         -- minutes to complete

── Resources (file attachments) ───────────────────────────
resources
  id, activity_id FK,
  file_id FK(files),
  sort_order INTEGER

── Files (central file registry) ──────────────────────────
files
  id UUID, uploaded_by FK(users),
  original_name VARCHAR(255), storage_key VARCHAR(500) UNIQUE,
  file_size BIGINT, mime_type VARCHAR(100),
  checksum VARCHAR(64),          -- SHA-256 for dedup
  created_at

── Quizzes ────────────────────────────────────────────────
quizzes
  id, activity_id FK UNIQUE,
  time_limit INTEGER,            -- seconds, NULL = unlimited
  max_attempts INTEGER DEFAULT 1,-- 0 = unlimited
  shuffle_questions BOOLEAN DEFAULT false,
  shuffle_options BOOLEAN DEFAULT false,
  show_correct_after ENUM('never','after_submit','after_close') DEFAULT 'after_submit',
  grade_method ENUM('highest','average','first','last') DEFAULT 'highest',
  passing_grade DECIMAL(5,2),    -- percentage
  open_date TIMESTAMPTZ, close_date TIMESTAMPTZ,
  require_password VARCHAR(50),  -- quiz access password
  one_page BOOLEAN DEFAULT false -- all questions on one page vs paginated

questions
  id, quiz_id FK,
  type ENUM('multiple_choice','multi_select','true_false','short_answer','essay','matching','fill_blank'),
  text TEXT NOT NULL,             -- question body (HTML)
  points DECIMAL(5,2) DEFAULT 1,
  sort_order INTEGER,
  explanation TEXT,               -- shown after grading
  case_sensitive BOOLEAN DEFAULT false,  -- for short_answer
  created_at

question_options
  id, question_id FK,
  text TEXT NOT NULL,
  is_correct BOOLEAN DEFAULT false,
  sort_order INTEGER,
  feedback TEXT,                  -- per-option feedback
  match_target TEXT               -- for matching questions (right column)

quiz_attempts
  id, quiz_id FK, user_id FK,
  attempt_number INTEGER NOT NULL,
  status ENUM('in_progress','submitted','graded','abandoned') DEFAULT 'in_progress',
  started_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ,
  time_spent INTEGER,            -- actual seconds spent
  score DECIMAL(5,2),            -- percentage
  raw_score DECIMAL(5,2),        -- points earned
  max_score DECIMAL(5,2),        -- total possible points
  graded_by FK(users),           -- NULL = auto-graded
  graded_at TIMESTAMPTZ,
  ip_address VARCHAR(45),
  UNIQUE(quiz_id, user_id, attempt_number)

quiz_responses
  id, attempt_id FK, question_id FK,
  selected_option_ids INTEGER[],  -- for MCQ/multi-select
  text_response TEXT,             -- for essay/short_answer
  match_pairs JSONB,              -- for matching: [{left_id, right_id}]
  is_correct BOOLEAN,
  points_earned DECIMAL(5,2),
  auto_feedback TEXT,             -- generated feedback
  manual_feedback TEXT,           -- teacher feedback (essay)
  UNIQUE(attempt_id, question_id)

── Assignments ────────────────────────────────────────────
assignments
  id, activity_id FK UNIQUE,
  due_date TIMESTAMPTZ,
  cutoff_date TIMESTAMPTZ,       -- hard deadline (no submissions after)
  max_file_size INTEGER DEFAULT 10485760,  -- 10MB
  allowed_file_types VARCHAR(200) DEFAULT '*',
  max_files INTEGER DEFAULT 5,
  max_grade DECIMAL(5,2) DEFAULT 100,
  submission_type ENUM('file','text','both') DEFAULT 'file',
  late_penalty DECIMAL(3,2) DEFAULT 0,  -- % per day late
  allow_resubmit BOOLEAN DEFAULT false

submissions
  id, assignment_id FK, user_id FK,
  status ENUM('draft','submitted','graded','returned') DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  grade DECIMAL(5,2),
  feedback TEXT,
  graded_by FK(users), graded_at TIMESTAMPTZ,
  is_late BOOLEAN DEFAULT false,
  late_days INTEGER DEFAULT 0,
  UNIQUE(assignment_id, user_id)  -- 1 submission per student (resubmit overwrites)

submission_files
  id, submission_id FK, file_id FK(files), sort_order

── Gradebook ──────────────────────────────────────────────
grade_categories
  id, course_id FK, name, weight DECIMAL(5,2), sort_order,
  drop_lowest INTEGER DEFAULT 0,  -- drop N lowest grades
  parent_id FK(self)

grade_items
  id, course_id FK, category_id FK(grade_categories),
  activity_id FK UNIQUE,          -- linked quiz/assignment
  name, max_grade DECIMAL(5,2),
  weight DECIMAL(5,2) DEFAULT 1,  -- relative weight within category
  extra_credit BOOLEAN DEFAULT false,
  hidden BOOLEAN DEFAULT false,
  locked BOOLEAN DEFAULT false

grades
  id, grade_item_id FK, user_id FK,
  grade DECIMAL(5,2),
  letter_grade VARCHAR(5),        -- A, B+, etc. (computed)
  feedback TEXT,
  graded_by FK(users), graded_at TIMESTAMPTZ,
  overridden BOOLEAN DEFAULT false,  -- manually overridden
  UNIQUE(grade_item_id, user_id)

── Forum ──────────────────────────────────────────────────
forums
  id, activity_id FK UNIQUE,
  type ENUM('general','qanda','single','announcements') DEFAULT 'general',
  allow_attachments BOOLEAN DEFAULT true

discussions
  id, forum_id FK, user_id FK,
  title VARCHAR(255) NOT NULL,
  pinned BOOLEAN DEFAULT false,
  locked BOOLEAN DEFAULT false,
  created_at, updated_at

posts
  id, discussion_id FK, user_id FK,
  parent_id FK(self),             -- nested replies (max 2 levels)
  content TEXT NOT NULL,           -- HTML from Tiptap
  created_at, updated_at, deleted_at

post_attachments
  id, post_id FK, file_id FK(files)

── Messaging ──────────────────────────────────────────────
conversations
  id, type ENUM('direct','group') DEFAULT 'direct',
  name VARCHAR(100),              -- for group chats
  course_id FK,                   -- optional: course-linked group
  created_at

conversation_members
  conversation_id FK, user_id FK,
  last_read_at TIMESTAMPTZ,
  muted BOOLEAN DEFAULT false,
  PRIMARY KEY(conversation_id, user_id)

messages
  id, conversation_id FK, sender_id FK(users),
  content TEXT NOT NULL,
  created_at, deleted_at

── Notifications ──────────────────────────────────────────
notifications
  id, user_id FK,
  type VARCHAR(50) NOT NULL,      -- 'quiz_graded', 'assignment_due', 'forum_reply', etc.
  title VARCHAR(255),
  body TEXT,
  data JSONB,                     -- {courseId, quizId, ...} for navigation
  read_at TIMESTAMPTZ,
  created_at
  INDEX(user_id, read_at)         -- fast unread count

── Calendar ───────────────────────────────────────────────
calendar_events
  id, user_id FK,                 -- NULL for course/system events
  course_id FK,                   -- NULL for personal events
  activity_id FK,                 -- NULL for manual events (auto-populated from quiz/assignment dates)
  title, description TEXT,
  start_at TIMESTAMPTZ, end_at TIMESTAMPTZ,
  type ENUM('assignment_due','quiz_open','quiz_close','course_event','personal','system'),
  created_at

── Parent Tracking ────────────────────────────────────────
parent_students
  id, parent_id FK(users), student_id FK(users),
  approved BOOLEAN DEFAULT false,
  approved_by FK(users),          -- admin who approved
  created_at,
  UNIQUE(parent_id, student_id)

── System Settings ────────────────────────────────────────
settings
  key VARCHAR(100) PRIMARY KEY,
  value TEXT,
  updated_at
  -- e.g.: 'site_name', 'max_upload_size', 'enrollment_policy', 'default_language'
```

### 0.5 Indexes (Performance-Critical)

```sql
-- Auth
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status) WHERE deleted_at IS NULL;

-- Courses
CREATE INDEX idx_enrollments_user ON enrollments(user_id, status);
CREATE INDEX idx_enrollments_course ON enrollments(course_id, role);
CREATE INDEX idx_courses_status ON courses(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_course_sections_order ON course_sections(course_id, sort_order);

-- Activities
CREATE INDEX idx_activities_section ON activities(section_id, sort_order);
CREATE INDEX idx_activity_completion_user ON activity_completion(user_id, activity_id);

-- Quizzes
CREATE INDEX idx_quiz_attempts_user ON quiz_attempts(user_id, quiz_id);
CREATE INDEX idx_quiz_attempts_status ON quiz_attempts(status) WHERE status = 'in_progress';
CREATE INDEX idx_quiz_responses_attempt ON quiz_responses(attempt_id);

-- Assignments
CREATE INDEX idx_submissions_assignment ON submissions(assignment_id, status);
CREATE INDEX idx_submissions_user ON submissions(user_id);

-- Grades
CREATE INDEX idx_grades_user ON grades(user_id);
CREATE INDEX idx_grades_item ON grades(grade_item_id);

-- Forum
CREATE INDEX idx_discussions_forum ON discussions(forum_id, pinned DESC, created_at DESC);
CREATE INDEX idx_posts_discussion ON posts(discussion_id, created_at);

-- Messages
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_conversation_members_user ON conversation_members(user_id);

-- Notifications
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, created_at DESC) WHERE read_at IS NULL;

-- Full-text search
CREATE INDEX idx_courses_search ON courses USING GIN(to_tsvector('english', title || ' ' || COALESCE(description, '')));
CREATE INDEX idx_discussions_search ON discussions USING GIN(to_tsvector('english', title));

-- Audit
CREATE INDEX idx_audit_user ON audit_log(user_id, created_at DESC);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);
```

### 0.6 Project Structure

```
src/
  app/
    proxy.ts                    # ⚠️ Next.js 16: was middleware.ts, redirects only
    (auth)/
      login/page.tsx
      forgot-password/page.tsx
      reset-password/[token]/page.tsx
    (dashboard)/
      layout.tsx                # Sidebar + topbar + notification bell
      page.tsx                  # Dashboard home (role-aware)
      courses/
        page.tsx                # Course listing + search
        new/page.tsx            # Teacher: create course
        [courseId]/
          layout.tsx            # Course sub-navigation
          page.tsx              # Course detail (sections + activities)
          edit/page.tsx         # Teacher: edit course
          grades/page.tsx       # Course gradebook (teacher view)
          participants/page.tsx # Enrollment management
      lessons/[lessonId]/page.tsx
      quiz/
        [quizId]/
          page.tsx              # Quiz info + start button
          attempt/page.tsx      # Active quiz taking (client component)
          review/[attemptId]/page.tsx
      assignments/
        [assignmentId]/
          page.tsx              # Assignment detail + submit
          submissions/page.tsx  # Teacher: view all submissions
      forum/
        [forumId]/
          page.tsx              # Discussion list
          new/page.tsx          # New discussion
          [discussionId]/page.tsx
      messages/
        page.tsx                # Inbox/conversation list
        [conversationId]/page.tsx
      calendar/page.tsx
      grades/page.tsx           # Student: my grades across courses
      profile/
        page.tsx
        edit/page.tsx
      admin/
        layout.tsx              # Admin sub-navigation
        page.tsx                # Admin dashboard (analytics)
        users/page.tsx
        users/[userId]/page.tsx
        courses/page.tsx
        categories/page.tsx
        settings/page.tsx
        audit-log/page.tsx
      parent/
        page.tsx                # Parent dashboard
        children/page.tsx
        [childId]/
          grades/page.tsx
          progress/page.tsx
    api/
      auth/[...nextauth]/route.ts
      upload/route.ts           # Presigned URL generation
      sse/notifications/route.ts
      ws/chat/route.ts          # WebSocket for chat (or separate service)
  components/
    ui/                         # shadcn/ui primitives (add as needed)
    layout/
      sidebar.tsx               # Role-aware navigation sidebar
      topbar.tsx                # User menu + notification bell
      breadcrumb.tsx
      mobile-nav.tsx
    course/
      course-card.tsx
      course-grid.tsx
      section-list.tsx
      activity-item.tsx
      enrollment-button.tsx
      progress-bar.tsx
    quiz/
      question-renderer.tsx     # Polymorphic: renders by question.type
      question-types/
        multiple-choice.tsx
        true-false.tsx
        short-answer.tsx
        essay.tsx
        matching.tsx
      quiz-timer.tsx            # Countdown, auto-submit
      quiz-navigation.tsx       # Question number grid
      quiz-results.tsx
      quiz-editor.tsx           # Teacher: create/edit quiz
      question-editor.tsx       # Teacher: create/edit question
    assignment/
      submission-form.tsx
      file-dropzone.tsx
      grading-form.tsx
      submission-list.tsx
    forum/
      discussion-list.tsx
      post-thread.tsx
      post-editor.tsx           # Tiptap wrapper
    gradebook/
      grade-table.tsx           # Sortable, filterable data table
      grade-chart.tsx
      grade-category-editor.tsx
    messages/
      conversation-list.tsx
      message-thread.tsx
      message-input.tsx
    calendar/
      calendar-view.tsx         # Month/week/day
      event-form.tsx
    admin/
      user-table.tsx
      user-form.tsx
      course-manager.tsx
      analytics-cards.tsx
    shared/
      avatar.tsx
      data-table.tsx            # Reusable table with sort/filter/pagination
      empty-state.tsx
      loading-skeleton.tsx
      confirm-dialog.tsx
      role-guard.tsx            # RBAC wrapper: hides children if no permission
      rich-editor.tsx           # Tiptap wrapper ('use client')
      file-upload.tsx
      search-input.tsx
      pagination.tsx
  lib/
    db/
      index.ts                  # Drizzle DB connection (postgres driver)
      schema/
        users.ts                # users, roles, permissions, user_roles
        courses.ts              # categories, courses, sections, enrollments
        activities.ts           # activities, lessons, resources, completion
        quizzes.ts              # quizzes, questions, options, attempts, responses
        assignments.ts          # assignments, submissions, files
        grades.ts               # grade_categories, grade_items, grades
        forum.ts                # forums, discussions, posts
        messages.ts             # conversations, members, messages
        notifications.ts
        calendar.ts
        files.ts
        settings.ts
        audit.ts
        relations.ts            # All Drizzle relations in one place
      migrations/               # SQL migration files
      seed.ts                   # Dev seed data
    auth/
      auth.ts                   # Auth.js v5 config
      auth.config.ts            # Edge-safe config (for proxy.ts)
      permissions.ts            # hasPermission(userId, 'course:create', courseId?)
    dal/                        # Data Access Layer — ALL DB queries go here
      users.dal.ts
      courses.dal.ts
      quizzes.dal.ts
      assignments.dal.ts
      grades.dal.ts
      forum.dal.ts
      messages.dal.ts
      notifications.dal.ts
    services/                   # Business logic (orchestrates DAL calls)
      quiz-grader.ts            # Auto-grade MCQ/TF/short-answer
      grade-calculator.ts       # Weighted grade aggregation
      notification-sender.ts    # Create notification + push via SSE
      file-manager.ts           # S3 upload/download/presign
    validations/                # Zod schemas
      auth.ts
      course.ts
      quiz.ts
      assignment.ts
      forum.ts
      message.ts
    utils.ts                    # cn() + general helpers
    constants.ts
  actions/                      # Server Actions (thin wrappers: validate → auth → DAL)
    auth.actions.ts
    course.actions.ts
    quiz.actions.ts
    assignment.actions.ts
    forum.actions.ts
    message.actions.ts
    grade.actions.ts
    admin.actions.ts
    file.actions.ts
  hooks/
    use-realtime.ts             # SSE client hook
    use-quiz-timer.ts           # Client-side countdown synced with server
    use-debounce.ts
    use-infinite-scroll.ts
  types/
    index.ts                    # DTOs, enums, shared types
```

---

## Phase 1: Auth + User Management (Week 1-2)

### Scope
- Database setup (PostgreSQL + Drizzle schema + migrations)
- Auth.js v5 with Credentials provider
- Login / Logout / Forgot password / Reset password
- JWT sessions with role in token
- proxy.ts redirect unauthenticated → /login
- User CRUD (admin only)
- Profile edit (self)
- RBAC: permission checks in DAL
- Seed data: 1 admin, 1 manager, 2 teachers, 5 students, 1 parent

### Key Implementation Details

**Auth.js split for proxy.ts compatibility:**
```
auth.config.ts  → Edge-safe (no DB imports), used by proxy.ts
auth.ts         → Full config with Drizzle adapter, used by Server Actions
```

**Password hashing:** bcryptjs (12 rounds)

**Session token:** JWT with `{ userId, email, role, name }` — avoid DB lookup on every request

**Rate limiting:** Redis-based — login: 5 attempts/minute per IP, API: 100 requests/minute per user

### Definition of Done
- [ ] Login with email/password → dashboard
- [ ] Wrong password shows error, rate-limited after 5 attempts
- [ ] Forgot password sends email → reset works
- [ ] Admin CRUD users (create, edit status, assign role)
- [ ] Profile page: edit name, avatar, password
- [ ] Unauthenticated → /login redirect
- [ ] Student cannot access /admin/* routes
- [ ] `npm run build` passes

---

## Phase 2: Course Management (Week 2-3)

### Scope
- Categories (hierarchical, admin only)
- Course CRUD (teacher/admin)
- Course sections (ordered, drag-reorder)
- Enrollment (teacher enrolls students, or student self-enrolls if public)
- Course listing (search, filter by category, enrolled/all)
- Course detail page (sections → activities list)

### Key Implementation Details

**Search:** PostgreSQL `to_tsvector` on `courses.title + description`, `WHERE` clauses for category/status

**Enrollment workflow:**
- Public courses: student clicks "Enroll" → immediate
- Enrolled-only: teacher/admin adds students manually or bulk CSV
- Pending approval: student requests → teacher approves

**Course copy:** Teacher can duplicate a course (new course with same sections + activities, no student data)

### Definition of Done
- [ ] Teacher creates course with cover image, sections
- [ ] Admin manages categories (tree structure)
- [ ] Student browses and enrolls in published courses
- [ ] Search by course name works
- [ ] Course page shows sections + activity placeholders
- [ ] Bulk CSV enrollment works
- [ ] `npm run build` passes

---

## Phase 3: Lessons & File Management (Week 3-4)

### Scope
- Lesson content (Tiptap rich editor → HTML stored in DB)
- File upload to S3 (presigned URLs, max 500MB for video)
- File resources (PDF, DOC, audio attached to activities)
- Video embedding (YouTube/Vimeo URL or uploaded MP4)
- Activity completion tracking
- Course progress bar (% of required activities completed)

### Key Implementation Details

**File upload flow:**
1. Client requests presigned URL via Server Action
2. Client uploads directly to S3 (no server bottleneck)
3. Client sends back S3 key to server
4. Server validates file exists in S3, records in `files` table
5. File served via CDN URL or presigned download URL

**Video:** V1 = YouTube/Vimeo embed URLs only. V2 = native upload + HLS streaming.

**Completion tracking:**
- `manual`: student clicks "Mark complete"
- `view`: completion recorded when lesson page is viewed
- `submit`: when quiz/assignment submitted
- `grade`: when graded
- `pass`: when grade ≥ threshold

### Definition of Done
- [ ] Teacher creates lesson with rich text + images
- [ ] Teacher uploads PDF/doc resources
- [ ] Video embed from YouTube/Vimeo works
- [ ] File upload to S3 with progress indicator
- [ ] Student views lesson → activity marked complete
- [ ] Course progress bar shows accurate %
- [ ] `npm run build` passes

---

## Phase 4: Quiz Engine (Week 4-6) ⚠️ MOST COMPLEX

### Scope
- Quiz settings (time limit, attempts, shuffle, grade method, open/close dates)
- Question types V1: Multiple Choice, Multi-Select, True/False, Short Answer, Essay
- Question types V2 (later): Matching, Fill-in-blank
- Quiz taking UI (timer, per-question navigation, auto-save)
- Auto-grading (MCQ, TF, Short Answer)
- Manual grading (Essay)
- Attempt review (show answers, explanations)
- Grade method (highest, average, first, last of attempts)

### Quiz Timer Architecture (Server-Authoritative)

```
START:
  1. Client calls startQuiz() Server Action
  2. Server records quiz_attempts.started_at = NOW()
  3. Server returns { attemptId, startedAt, timeLimit }
  4. Client starts countdown: remaining = timeLimit - (now - startedAt)

DURING:
  5. Every 30s: Client sends saveResponses(attemptId, responses) Server Action
  6. Server validates attemptId belongs to user, attempt status = 'in_progress'
  7. Server upserts quiz_responses

SUBMIT:
  8. Client calls submitQuiz(attemptId) OR timer hits 0
  9. Server checks: NOW() ≤ startedAt + timeLimit + 60s grace
  10. Server auto-grades MCQ/TF/Short, marks essay as 'pending_review'
  11. Server updates attempt: status='submitted', finished_at=NOW(), score

EDGE CASES:
  - Network disconnect: responses saved every 30s, no data loss
  - Browser close: attempt stays 'in_progress', student can resume
  - Timer expired but not submitted: cron job marks abandoned after 1 hour
  - Server restart: timer reconstructed from startedAt in DB
```

### Auto-Grading Logic

```typescript
// quiz-grader.ts
function gradeQuestion(question, response): { isCorrect, pointsEarned } {
  switch (question.type) {
    case 'multiple_choice':
      // Exact match: selected option must be the correct one
      return response.selectedOptionIds[0] === correctOptionId
    case 'multi_select':
      // All correct selected, no incorrect: full points
      // Partial: (correct_selected / total_correct) × points × (1 - incorrect_penalty)
    case 'true_false':
      // Same as single MCQ
    case 'short_answer':
      // Trim, lowercase, compare against accepted_answers[]
      // Optional: regex match if case_sensitive=false
    case 'essay':
      // Return { isCorrect: null, pointsEarned: null } — manual grading
  }
}
```

### Definition of Done
- [ ] Teacher creates quiz with MCQ, TF, Short Answer, Essay questions
- [ ] Student takes quiz with working countdown timer
- [ ] Answers auto-save every 30s (no data loss on disconnect)
- [ ] Auto-grading correct for MCQ, TF, Short Answer
- [ ] Essay queued for manual grading → teacher grades → student sees
- [ ] Multiple attempts: grade method applied correctly
- [ ] Quiz review shows correct/incorrect with explanations
- [ ] Cannot submit after time limit + 60s grace
- [ ] `npm run build` passes

---

## Phase 5: Assignments (Week 5-6)

### Scope
- Assignment creation (due date, cutoff, file types, max grade)
- File submission (drag-drop, multi-file, text)
- Grading interface (teacher: inline grade + feedback)
- Late submission handling (automatic penalty calculation)
- Resubmission support
- Email notification on grade release

### Definition of Done
- [ ] Teacher creates assignment with due date + instructions
- [ ] Student uploads files via drag-drop
- [ ] Late indicator shows after due date, auto-calculates penalty
- [ ] Teacher grades with feedback, student notified
- [ ] Resubmit overwrites previous (if allowed)
- [ ] `npm run build` passes

---

## Phase 6: Gradebook (Week 6-7)

### Scope
- Student view: my grades per course
- Teacher view: all students grade table (sortable, filterable)
- Grade categories with weights
- Auto-calculate from quiz + assignment scores
- Drop lowest N grades in a category
- Letter grade mapping (configurable: A ≥ 90, B ≥ 80, etc.)
- Manual grade override
- CSV export
- Parent view: linked student's grades

### Grade Calculation

```
Course Grade = Σ (category_weight × category_grade)
Category Grade = (Σ item_grade_% × item_weight) / (Σ item_weight)
  with: drop_lowest applied before calculation
  with: extra_credit items added on top (not counted in denominator)
```

### Definition of Done
- [ ] Student sees per-course grades with letter grades
- [ ] Teacher sees full gradebook table
- [ ] Grades auto-sync from quiz + assignment
- [ ] Weighted categories work correctly
- [ ] CSV export downloads
- [ ] Parent sees linked children's grades
- [ ] `npm run build` passes

---

## Phase 7: Forum & Discussion (Week 7-8)

### Scope
- Forum per course (general, Q&A, announcements)
- Create discussion threads
- Reply with nested posts (max 2 levels)
- Rich text editor (Tiptap)
- File attachments on posts
- Moderation: pin, lock, delete (teacher/admin)
- Notification on reply

### Definition of Done
- [ ] Forum activity in course section
- [ ] Student creates discussion with Tiptap editor
- [ ] Nested replies work (2 levels)
- [ ] Teacher can pin/lock/delete
- [ ] File attachments upload + display
- [ ] Notification sent on reply
- [ ] `npm run build` passes

---

## Phase 8: Messaging & Notifications (Week 8-9)

### Scope
- Direct messages (1:1)
- Group conversations (course-linked)
- SSE for realtime notification delivery
- WebSocket for chat typing indicators (optional V2)
- Notification center (bell icon, unread count, mark read)
- Notification types: quiz_graded, assignment_due, forum_reply, message_received, enrollment_approved
- Email digest option (daily unread summary)

### SSE Architecture

```
/api/sse/notifications (GET, streaming)
  1. Auth check: extract user from JWT
  2. Open ReadableStream
  3. Poll Redis pub/sub channel `notifications:${userId}` every 2s
  4. Push new notifications as SSE events
  5. Client reconnects automatically (EventSource built-in)

Server Action → insert notification in DB → publish to Redis → SSE picks up → client receives
```

### Definition of Done
- [ ] Direct messaging between any two users
- [ ] Messages appear without page refresh (SSE)
- [ ] Notification bell shows unread count
- [ ] Clicking notification navigates to relevant page
- [ ] At least 5 notification types working
- [ ] `npm run build` passes

---

## Phase 9: Calendar (Week 9)

### Scope
- Month view calendar
- Auto-populated from quiz open/close dates, assignment due dates
- Teacher can add course events
- Student can add personal events
- Upcoming events widget on dashboard

### Definition of Done
- [ ] Calendar shows quiz/assignment dates automatically
- [ ] Teacher adds course events
- [ ] Student adds personal events
- [ ] Dashboard "Upcoming" widget works
- [ ] `npm run build` passes

---

## Phase 10: Parent Portal (Week 9-10)

### Scope
- Admin links parent ↔ student
- Parent dashboard: overview of all linked children
- View child's course progress, grades, activity
- Read-only (parent cannot modify anything)
- Optional: notification when child's grade drops

### Definition of Done
- [ ] Admin creates parent-student link
- [ ] Parent dashboard shows children cards
- [ ] Parent views child's grades + progress
- [ ] No edit capabilities for parent
- [ ] `npm run build` passes

---

## Phase 11: Admin Panel (Week 10-11)

### Scope
- Dashboard: active users, course count, recent activity charts
- User management: bulk CSV import, activate/suspend
- Course management: approve, feature, archive
- Category management
- System settings: site name, upload limits, enrollment policy
- Audit log viewer (who did what when)
- Backup: course export as JSON

### Definition of Done
- [ ] Admin dashboard with analytics cards
- [ ] Bulk user CSV import (email, name, role)
- [ ] Audit log searchable by user/action/date
- [ ] System settings editable and persisted
- [ ] Course export/import as JSON
- [ ] `npm run build` passes

---

## Phase 12: Polish & Production (Week 11-12)

### Scope
1. **Performance:** DB query optimization, Redis caching hot paths, image optimization
2. **Mobile responsive:** All pages at 390px+
3. **Error handling:** Error boundaries, toast notifications, optimistic UI
4. **Accessibility:** Keyboard navigation, ARIA, screen reader, WCAG 2.1 AA
5. **SEO:** Dynamic meta tags per course
6. **Testing:** E2E critical paths (Playwright), unit tests for grading logic
7. **Docker:** Production multi-stage Dockerfile + docker-compose (app + postgres + redis)
8. **CI/CD:** GitHub Actions: lint → typecheck → test → build → deploy
9. **Monitoring:** Sentry error tracking, health check endpoint
10. **Documentation:** README, API docs, deployment guide

### Definition of Done
- [ ] Lighthouse score ≥ 90 (Performance, Accessibility, Best Practices)
- [ ] All critical user flows tested (login → enroll → quiz → grade)
- [ ] Docker compose starts full stack with `docker compose up`
- [ ] CI pipeline green on push
- [ ] README with setup instructions

---

## Packages to Install (Complete List)

```bash
# ── Database ──
npm i drizzle-orm postgres
npm i -D drizzle-kit

# ── Auth ──
npm i next-auth@beta @auth/drizzle-adapter bcryptjs
npm i -D @types/bcryptjs

# ── Validation ──
npm i zod

# ── File Storage ──
npm i @aws-sdk/client-s3 @aws-sdk/s3-request-presigner

# ── Rich Text Editor ──
npm i @tiptap/react @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-link @tiptap/extension-placeholder @tiptap/pm

# ── Email ──
npm i resend

# ── Cache ──
npm i @upstash/redis

# ── Date ──
npm i date-fns

# ── File Upload UI ──
npm i react-dropzone

# ── Sanitization ──
npm i dompurify isomorphic-dompurify

# ── shadcn/ui components (add incrementally) ──
# npx shadcn@latest add button input select textarea dialog table tabs card
# npx shadcn@latest add badge avatar dropdown-menu toast calendar popover
# npx shadcn@latest add command separator sheet skeleton switch label
# npx shadcn@latest add alert-dialog checkbox radio-group progress

# ── Dev tools ──
npm i -D @playwright/test
```

---

## Security Checklist

- [ ] Password hashing: bcryptjs 12 rounds
- [ ] CSRF: Server Actions built-in CSRF protection
- [ ] Rate limiting: Redis-based per IP (login) and per user (API)
- [ ] Input validation: Zod on every Server Action
- [ ] SQL injection: Drizzle parameterized queries (no raw SQL)
- [ ] XSS: React auto-escape + DOMPurify for rich text rendering
- [ ] File upload: MIME type validation (magic bytes, not just extension), size limits
- [ ] Auth bypass: Auth checked in DAL, not just proxy.ts (CVE-2025-29927)
- [ ] Session: JWT in httpOnly, secure, sameSite=lax cookies
- [ ] CORS: Default same-origin (Next.js built-in)
- [ ] Content Security Policy: Strict CSP headers in next.config.ts
- [ ] Audit logging: Admin actions recorded
- [ ] Soft deletes: Users and courses never hard-deleted

---

## Performance Strategy

| Concern | Solution |
|---------|----------|
| 1000 concurrent quiz takers | Redis caches active attempt state; DB writes batched every 30s |
| Course listing | PostgreSQL full-text index on title+description; paginated (20/page) |
| Gradebook for 200 students | Single query with JOINs, no N+1; denormalized course_grade on enrollments |
| Notification count | Redis counter per user, decremented on read |
| File downloads | Presigned S3 URLs (CDN edge, no server proxy) |
| Dashboard queries | Materialized view or Redis cache, refreshed every 5 min |
| Connection pooling | `postgres` package built-in pooling (max 20 connections) |

---

## Self-Critique & Known Risks

### CRITICAL
1. **Timeline is aggressive** — 12 weeks for 1 dev is realistic ONLY if features are built sequentially with no scope creep. Quiz engine alone could take 3 weeks.
   - **Mitigation:** Ship MVP (Phase 0-5) first. That's a functional LMS with auth, courses, quizzes, assignments. Everything else is enhancement.

2. **No data migration plan from existing Moodle** — If GELA has existing data, importing it is a separate project.
   - **Mitigation:** Build Moodle XML import tool as Phase 13 (post-launch).

### HIGH
3. **Video streaming at scale** — V1 uses YouTube embeds. Native upload needs HLS transcoding (FFmpeg) which is CPU-intensive.
   - **Mitigation:** V1 = embeds only. V2 = use Cloudflare Stream or Mux for transcoding.

4. **Chat WebSocket** — Next.js doesn't natively support WebSocket. Need separate WS server or use Pusher/Ably.
   - **Mitigation:** V1 = polling-based chat (simple, 3s interval). V2 = Pusher/Ably for realtime.

5. **Rich text security** — User-submitted HTML (Tiptap) needs sanitization on RENDER, not just on save.
   - **Mitigation:** DOMPurify on every render of user HTML content.

### MEDIUM
6. **No offline support** — Students in areas with poor connectivity can't take quizzes offline.
   - **Mitigation:** V2: Service Worker + IndexedDB for offline quiz taking, sync on reconnect.

7. **No mobile app** — Web-only. Mobile experience depends on responsive CSS.
   - **Mitigation:** PWA (manifest.json + service worker) for "Add to Home Screen" experience.

8. **No multi-language** — English only V1.
   - **Mitigation:** Use next-intl when Vietnamese language is needed.

9. **No SCORM/xAPI compliance** — Can't import external learning packages.
   - **Mitigation:** Out of scope for V1. Consider V3+ if needed.

### LOW
10. **Test coverage** — Only E2E + grading unit tests. No integration tests.
   - **Mitigation:** Add integration tests as bugs are found (test-on-fix policy).

---

## MVP vs Full Product

| | MVP (Phase 0-5) | Full (Phase 0-12) |
|--|---|---|
| **Timeline** | ~6 weeks | ~12-16 weeks |
| **Roles** | Student, Teacher, Admin | + Manager, Parent |
| **Features** | Auth, Courses, Lessons, Quiz (MCQ/TF), Assignments, Basic Grades | + Forum, Chat, Calendar, Full Gradebook, Admin Panel |
| **Quiz types** | MCQ, True/False, Short Answer, Essay | + Matching, Fill-blank, Question pools |
| **Files** | S3 upload, YouTube embed | + Native video, batch upload |
| **Realtime** | None (page refresh) | SSE notifications, polling chat |
| **Shippable?** | ✅ Yes, functional LMS | ✅ Yes, feature-complete LMS |

**Recommendation:** Ship MVP first, get user feedback, then iterate.

---

## Implementation Order (Dependency Graph)

```
Week 1:    [Phase 0: Foundation] ──→ [Phase 1: Auth]
Week 2-3:  [Phase 1: Auth] ──→ [Phase 2: Courses]
Week 3-4:  [Phase 2] ──→ [Phase 3: Lessons/Files]
Week 4-6:  [Phase 3] ──→ [Phase 4: Quiz Engine] ⚠️ critical path
Week 5-6:  [Phase 3] ──→ [Phase 5: Assignments] (parallel with Quiz)
Week 6-7:  [Phase 4+5] ──→ [Phase 6: Gradebook]
           ══════════ MVP SHIPPED ══════════
Week 7-8:  [Phase 6] ──→ [Phase 7: Forum]
Week 8-9:  [Phase 1] ──→ [Phase 8: Messaging] (parallel)
Week 9:    [Phase 8] ──→ [Phase 9: Calendar]
Week 9-10: [Phase 6] ──→ [Phase 10: Parent Portal]
Week 10-11:[All] ──→ [Phase 11: Admin Panel]
Week 11-12:[All] ──→ [Phase 12: Polish]
```
