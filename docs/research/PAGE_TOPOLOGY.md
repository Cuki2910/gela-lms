# GELA LMS — Page Topology (Primary School Focus)

This document defines the layout structure and element hierarchy for the GELA LMS, simplified and optimized for primary school students (cấp 1 - Grades 1-5).

---

## 1. Main Page Layout (`src/app/(dashboard)/layout.tsx`)

A parent shell that wraps all dashboard sub-pages. It provides a simple, kid-friendly sidebar on desktop and a mobile navigation bar at the bottom.

### Component Hierarchy
*   **Header / Topbar** (`src/components/layout/app-header.tsx`)
    *   **GELA online Logo:** Friendly logo with soft background.
    *   **Welcome Badge:** Shows student's profile picture or character avatar + their name (e.g. "Hi, Khang! 🌟").
    *   **Quick Search:** Simplified search box.
    *   **Quick Links:** Notifications and Profile popup.
*   **Sidebar** (`src/components/layout/app-sidebar.tsx`)
    *   Clean, vertical navigation with large, colorful icons:
        *   `Home` (Dashboard)
        *   `Courses` (My Study Space 📚)
        *   `Calendar` (Schedule 📅)
        *   `Messages` (Chat 💬)
        *   `Profile` (My Account 👤)
*   **Main Content Wrapper**
    *   Responsive container showing breadcrumbs and page content with generous spacing.

---

## 2. Dashboard Page (`src/app/(dashboard)/page.tsx`)

The landing panel after login, showing the student's study summary.

### Component Layout
1.  **Friendly Welcome Banner:**
    *   Greeting: "Chào mừng bạn quay trở lại, Khang Nguyễn! 🚀"
    *   Slogan: "Your Bridge to International Success"
    *   Playful elements: Kid-friendly characters, stars, or study goals.
2.  **Course Grid (`src/features/courses/components/course-grid.tsx`):**
    *   Displays large, visually appealing cards for enrolled courses:
        *   **Grade 1 English** (Large English book illustration, green color theme)
        *   **Maths & Science** (Math/Science theme, blue/yellow color theme)
    *   Each card features a large progress bar and score stats represented as stars (e.g., ⭐⭐⭐).
3.  **My Daily Tasks / Timeline:**
    *   A simplified checklist of upcoming tasks (Quizzes, homework assignments) with visual labels.
    *   Example: "Làm bài trắc nghiệm Tuần 35 📝" (Due in 2 days) or "Nộp bài tập Nghe 🎧".
4.  **Kid-Friendly Interactive Calendar:**
    *   A simplified, color-coded calendar highlighting study days (Green), homework due dates (Red), and live sessions (Blue).

---

## 3. Course Details Page (`src/app/(dashboard)/courses/[courseId]/page.tsx`)

The learning page for a specific subject (e.g., Grade 1 English).

### Component Layout
1.  **Course Header:**
    *   Subject title with large fonts (e.g., "📚 Grade 1 English") and a main progress indicator (e.g., "Bạn đã hoàn thành 40% khóa học!").
2.  **Interactive Week Selector:**
    *   A simple dropdown or slider to switch between weeks/lessons easily.
3.  **Lesson Learning Path (Grid of Cards):**
    *   Each week or lesson is represented by a large card:
        *   Title: "Tuần 34 — Lesson 2: Vocabulary"
        *   Activities preview: showing icons for Video, Reading, and Homework.
        *   Completion status: Large checkmarks (✅) or stars (⭐) when all tasks in that lesson are completed.
4.  **Lesson Navigation:**
    *   Large "Trước" (Back) and "Tiếp theo" (Next) buttons at the bottom.

---

## 4. UI/UX Rules for Primary School (Grades 1-5)

*   **Colors:** Use Gela Green (`#72bf44`) for headers and primary success indicators; Gela Gold (`#ffd101`) for hover effects, active routes, and stars/achievements.
*   **Typography:** Large font sizes (Base text size ≥ 16px; Headings ≥ 24px) using clean fonts (Poppins / Inter).
*   **Target Size:** All clickable elements (buttons, inputs, menu items) must have a height of at least 48px to be easily clickable on mobile and tablet screens.
*   **Encouraging Feedback:** Use confetti, positive alerts, and friendly modals when students submit homework or pass a quiz.
