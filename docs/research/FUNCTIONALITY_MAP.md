# EMG LMS Functionality Map

Source: read-only browser inspection of `https://lms.emg.edu.vn/` with the provided student account.

## Scope captured

- Role observed: student (`KN Khang Nguyễn Phúc`).
- Courses observed: Grade 1 English (`id=2`) and M And S (`id=4`).
- Assignment submission flow was not present in the observed Grade 1 courses.
- Messaging exists in Moodle routing but is disabled by site administration.

## Global shell

### Header

- Logo: EMG Education.
- Search input: `Search anything here`.
- Language switcher: US/VN flag UI.
- Notification bell with popover and `See all` flow.
- User profile chip: initials + full name; links to profile/account page.

### Bottom navigation

- Fixed bottom icon bar.
- Shortcuts: Home, leaderboard/cup, courses/modules, fullscreen, settings, mail/messages, help.
- Visual: rounded icon buttons, child-friendly spacing, bright primary colors.

## Dashboard

- URL: `https://lms.emg.edu.vn/my/`
- Purpose: student landing page + course launcher.
- Hero: `EMG Integrated Programme LMS`, welcome copy, classroom/student illustration.
- Filters: school year `2025-2026`, grade `Grade 1`.
- Course buttons: `English` → `/course/view.php?id=2&categoryid=4`; `M And S` → `/course/view.php?id=4&categoryid=4`.
- Footer: `Copyright EMG Education © 2025`.

## Course overview

### English course

- URL: `https://lms.emg.edu.vn/course/view.php?id=2&categoryid=4`
- Title: `Grade 1 English`.
- Subtitle: `Learning English 2025_NTH(1)_1.2E`.
- Horizontal carousel of week/lesson cards, e.g. `Week 34 - Lesson 2`, `Week 35 - Lesson 1`.
- Bottom progress tracker + `Back` / `Next` controls.
- Section URL example: `/course/view.php?id=2&section=70`.
- Section shows activity columns/cards with stars/scores, e.g. `0/10`, `0/17`.
- Activity types: SCORM, resource files, quizzes.

### M And S course

- URL: `https://lms.emg.edu.vn/course/view.php?id=4&categoryid=4`
- Same course-carousel + section activity-card model.

## Lesson / content activities

### SCORM player

- URL pattern: `/mod/scorm/player.php?a=...&currentorg=...`
- Breadcrumb example: `Grade 1 English / Week 34 - Lesson 2 / W34E2 - Agenda - Báo bài - có audio`.
- Full activity view with top breadcrumbs, close `X`, central slide/content region, embedded audio buttons, bottom `Prev` / `Next` activity controls.
- Student reviews agenda/recap/lesson slides and moves between activities without returning to course page.

### Resource/file view

- URL pattern: `/mod/resource/view.php?...`
- Reuses activity shell; inline content where possible; next/previous activity navigation remains available.

## Quiz flow

### Quiz intro

- URL example: `https://lms.emg.edu.vn/mod/quiz/view.php?id=13515&forceview=1`
- Shows completion/status info, grade method `Highest grade`, primary `Attempt quiz` button.

### Quiz attempt

- URL example: `/mod/quiz/attempt.php?attempt=3183127&cmid=13515`
- Top breadcrumb banner + close `X`.
- Two-column layout.

#### Left: question pane

- Metadata: `Question 1`, `Not yet answered`, `Marked out of 1.00`, `Flag question`.
- Rich interactive question content; observed drag/drop style blocks/images and color-coded answer/drop areas.
- Pagination: `Previous page`, `Next page`.

#### Right: quiz navigation drawer

- Toggle: `Close block drawer`.
- `Quiz navigation` grid, observed questions `1` to `7`.
- `Finish attempt ...` link.

> Safety note: inspection did not submit/finish quiz attempts.

## Assignments

- Checked `/mod/assign/index.php?id=2` and `/mod/assign/index.php?id=4`.
- No assignment submission flow found for observed Grade 1 courses.
- Keep assignment module in GELA LMS, but need another reference course/account for EMG-specific assignment UI.

## Gradebook

- URL: `https://lms.emg.edu.vn/grade/report/user/index.php?id=2`
- Header tabs: `Course`, `Participants`, `Grades` active, `Competencies`.
- Dropdown: `User report`.
- Student header: avatar + `KN Khang Nguyễn Phúc`.
- Table columns: `Grade item`, `Calculated weight`, `Grade`, `Range`, `Percentage`, `Feedback`, `Contribution to course total`.
- Rows grouped by course; items include quizzes and SCORM activities with scores/ranges/percentages/feedback.

## Calendar

- URL: `https://lms.emg.edu.vn/calendar/view.php`
- Filters: year `emg-year`, grade `emg-grade`, course `calendar-course-filter`.
- Modes: Month, Week, Day.
- Agenda groups: `Sáng` (`6:00 - 9:00`), `Chiều` (`13:00 - 16:00`), `Tối` (`19:00 - 22:00`).
- Legend: `Giờ học trực tuyến`, `Hạn nộp bài tập về nhà`, `Bắt đầu làm quiz`, `Hạn nộp quiz`, `Khác`.
- Sidebar: mini-calendar, full calendar link, import/export links.

## Notifications

- URL: `https://lms.emg.edu.vn/message/output/popup/notifications.php`
- Access: bell popover → `See all`.
- Layout: left notification list, right detail pane.

## Messaging

- URL: `https://lms.emg.edu.vn/message/index.php`
- State: disabled by administrator.
- Visible message: `Messaging is disabled on this site`.
- GELA should support global enable/disable messaging setting.

## Profile / account settings

- URL: `https://lms.emg.edu.vn/user/profile.php`
- Two-column layout.
- Left: avatar, `Edit photo`, Email, Phone, City, Address, `Log out`.
- Right: `Account Settings`, fields for First Name, Last Name, Email Address, Phone Number, Home Address, City, User Name, buttons `Update` / `Cancel`.

## Build priorities for GELA clone

1. Dashboard shell: header, filters, course launcher, bottom nav.
2. Course carousel + section activity board.
3. SCORM-like lesson/resource viewer shell with breadcrumbs, close, prev/next.
4. Quiz intro + attempt UI with question pane, metadata, pagination, nav drawer.
5. Gradebook user report table.
6. Calendar agenda with year/grade/course filters.
7. Profile/account settings page.
8. Notifications list/detail.
9. Messaging global enable/disable setting.
10. Assignment flow only after new reference account/course shows real assignment UI.
