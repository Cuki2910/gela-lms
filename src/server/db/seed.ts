import { randomBytes, scryptSync } from "node:crypto";

import { db } from ".";
import { roles } from "./schema/roles";
import { users } from "./schema/users";
import { courses, courseSections, enrollments } from "./schema/courses";
import { activities, activityCompletion, lessons } from "./schema/lessons";
import { quizzes, questions, questionOptions, quizAttempts, quizResponses } from "./schema/quizzes";
import { assignments, submissions } from "./schema/assignments";
import { chatRooms, chatRoomMembers, chatMessages } from "./schema/messages";
import { calendarEvents } from "./schema/calendar";
import { parentStudentLinks } from "./schema/parent_child";
import { inArray } from "drizzle-orm";

const DEFAULT_PASSWORD = "gela123";

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

// ── Helpers ─────────────────────────────────────────────
function hoursAgo(h: number) {
  return new Date(Date.now() - h * 60 * 60 * 1000);
}
function daysFromNow(d: number) {
  return new Date(Date.now() + d * 24 * 60 * 60 * 1000);
}
/** Build a Date for the Nth day of the current month at the given hour:minute. */
function thisMonth(day: number, hour: number, minute: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), day, hour, minute, 0, 0);
}

async function main() {
  const passwordHash = hashPassword(DEFAULT_PASSWORD);

  // Hide legacy demo users from earlier seeds so admin demo stays clean.
  await db
    .update(users)
    .set({ deletedAt: new Date() })
    .where(inArray(users.id, [
      "user-admin-001",
      "user-manager-001",
      "user-teacher-001",
      "user-teacher-002",
      "user-student-khang",
      "user-student-an",
      "user-student-bao",
      "user-student-chi",
      "user-student-duc",
      "user-parent-001",
    ]));

  await db
    .update(courses)
    .set({ visible: false })
    .where(inArray(courses.id, ["course-english-1", "course-maths-science-1"]));

  // ═══════════════════════════════════════════════════════
  // 1. ROLES
  // ═══════════════════════════════════════════════════════
  for (const role of [
    { id: "admin", name: "Admin", description: "Full system access" },
    { id: "manager", name: "Manager", description: "Course and user management" },
    { id: "teacher", name: "Teacher", description: "Create and manage courses" },
    { id: "student", name: "Student", description: "Take courses and quizzes" },
    { id: "parent", name: "Parent", description: "View child progress" },
  ]) {
    await db.insert(roles).values(role).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 2. USERS
  // ═══════════════════════════════════════════════════════
  const userSeed = [
    { id: "admin-id", name: "Admin GELA", email: "demo.admin@gela.edu.vn", roleId: "admin" },
    { id: "manager-id", name: "Manager Linh", email: "demo.manager@gela.edu.vn", roleId: "manager" },
    { id: "teacher-john-id", name: "Teacher John", email: "demo.john@gela.edu.vn", roleId: "teacher" },
    { id: "teacher-minh-id", name: "Teacher Minh", email: "demo.minh@gela.edu.vn", roleId: "teacher" },
    { id: "khang-id", name: "Khang Nguyễn Phúc", email: "demo.khang@gela.edu.vn", roleId: "student" },
    { id: "an-id", name: "Nguyễn An", email: "demo.an@gela.edu.vn", roleId: "student" },
    { id: "bao-id", name: "Trần Bảo", email: "demo.bao@gela.edu.vn", roleId: "student" },
    { id: "chi-id", name: "Lê Chi", email: "demo.chi@gela.edu.vn", roleId: "student" },
    { id: "duc-id", name: "Phạm Đức", email: "demo.duc@gela.edu.vn", roleId: "student" },
    { id: "parent-id", name: "Nguyễn Phúc Hải", email: "demo.parent@gela.edu.vn", roleId: "parent" },
  ];
  for (const u of userSeed) {
    await db
      .insert(users)
      .values({ ...u, passwordHash, status: "active", deletedAt: null })
      .onConflictDoUpdate({
        target: users.id,
        set: { name: u.name, email: u.email, passwordHash, roleId: u.roleId, status: "active", deletedAt: null },
      });
  }

  // ═══════════════════════════════════════════════════════
  // 3. COURSES
  // ═══════════════════════════════════════════════════════
  for (const c of [
    {
      id: "english-1",
      code: "GELA-ENG-01",
      title: "Grade 1 English",
      description: "Recap lessons, vocabulary quests, listening practice, weekly quiz.",
      createdBy: "teacher-john-id",
    },
    {
      id: "maths-science-1",
      code: "GELA-MATH-01",
      title: "Grade 1 Maths & Science",
      description: "Numbers, shapes, experiments, science missions.",
      createdBy: "teacher-minh-id",
    },
  ]) {
    await db
      .insert(courses)
      .values({ ...c, visible: true, status: 'published' })
      .onConflictDoUpdate({
        target: courses.id,
        set: { title: c.title, code: c.code, description: c.description, createdBy: c.createdBy, visible: true, status: 'published' },
      });
  }

  // ═══════════════════════════════════════════════════════
  // 4. SECTIONS
  // ═══════════════════════════════════════════════════════
  for (const s of [
    { id: "sec-34", courseId: "english-1", title: "Week 34 - Lesson 2: Daily Routines & Actions", sortOrder: 0 },
    { id: "sec-35", courseId: "english-1", title: "Week 35 - Lesson 1: In the Classroom", sortOrder: 1 },
    { id: "sec-ms-34", courseId: "maths-science-1", title: "Week 34 - Numbers 1-20", sortOrder: 0 },
  ]) {
    await db.insert(courseSections).values(s).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 5. ACTIVITIES
  // ═══════════════════════════════════════════════════════
  for (const a of [
    // sec-34 (English week 34)
    { id: "act-lesson-1", sectionId: "sec-34", type: "lesson", title: "Video lesson: Daily Actions", sortOrder: 0 },
    { id: "act-eng-2", sectionId: "sec-34", type: "lesson", title: "Vocabulary flashcards", sortOrder: 1 },
    { id: "act-assign-1", sectionId: "sec-34", type: "assignment", title: "Bài tập về nhà: Nghe & Nhắc lại (Audio) 🎧", sortOrder: 2 },
    { id: "act-eng-4", sectionId: "sec-34", type: "quiz", title: "Quiz: Daily Routines", sortOrder: 3 },
    // sec-35 (English week 35)
    { id: "act-lesson-2", sectionId: "sec-35", type: "lesson", title: "Video lesson: Classroom objects", sortOrder: 0 },
    { id: "act-eng-6", sectionId: "sec-35", type: "lesson", title: "Reading practice", sortOrder: 1 },
    { id: "act-eng-7", sectionId: "sec-35", type: "assignment", title: "Homework: Draw your Classroom", sortOrder: 2 },
    { id: "act-eng-8", sectionId: "sec-35", type: "quiz", title: "Quiz: School items", sortOrder: 3 },
    // sec-ms-34 (Maths & Science week 34)
    { id: "act-ms-1", sectionId: "sec-ms-34", type: "lesson", title: "Video: Counting to 20", sortOrder: 0 },
    { id: "act-ms-2", sectionId: "sec-ms-34", type: "quiz", title: "Quiz: Number recognition", sortOrder: 1 },
    { id: "act-ms-3", sectionId: "sec-ms-34", type: "assignment", title: "Worksheet: Write numbers", sortOrder: 2 },
  ]) {
    await db
      .insert(activities)
      .values({ ...a, visible: true })
      .onConflictDoUpdate({
        target: activities.id,
        set: { sectionId: a.sectionId, type: a.type, title: a.title, sortOrder: a.sortOrder, visible: true },
      });
  }

  // ═══════════════════════════════════════════════════════
  // 6. LESSONS
  // ═══════════════════════════════════════════════════════
  for (const l of [
    {
      id: "lesson-1",
      activityId: "act-lesson-1",
      videoUrl: "https://www.youtube.com/embed/eUXkj6j6Ezw",
      videoDuration: 120,
      estimatedTime: 10,
      contentHtml: `
        <h2>🌞 Daily Routines — Vocabulary</h2>
        <ul>
          <li><strong>Brush teeth</strong> 🦷 — Đánh răng</li>
          <li><strong>Wash face</strong> 🧼 — Rửa mặt</li>
          <li><strong>Eat breakfast</strong> 🥣 — Ăn sáng</li>
          <li><strong>Go to school</strong> 🎒 — Đi học</li>
        </ul>
        <p>Watch the video and repeat after the teacher!</p>
      `,
    },
    {
      id: "lesson-eng-2",
      activityId: "act-eng-2",
      videoUrl: null,
      videoDuration: null,
      estimatedTime: 8,
      contentHtml: `
        <h2>🃏 Vocabulary Flashcards — Daily Routines</h2>
        <ul>
          <li><strong>Wake up</strong> ⏰ — Thức dậy</li>
          <li><strong>Get dressed</strong> 👕 — Mặc quần áo</li>
          <li><strong>Have lunch</strong> 🍱 — Ăn trưa</li>
          <li><strong>Do homework</strong> 📝 — Làm bài tập</li>
        </ul>
        <p>Practice saying each word 3 times!</p>
      `,
    },
    {
      id: "lesson-eng-6",
      activityId: "act-eng-6",
      videoUrl: null,
      videoDuration: null,
      estimatedTime: 12,
      contentHtml: `
        <h2>📖 Reading Practice — Classroom Story</h2>
        <p>Read the short story below and answer the questions:</p>
        <blockquote><em>"Hello! My name is Tom. I go to school every day. I have a red school bag. In my bag, I have a pencil, a ruler, and a book. I like my classroom!"</em></blockquote>
        <ol>
          <li>What color is Tom's school bag?</li>
          <li>What does Tom have in his bag?</li>
          <li>Does Tom like his classroom?</li>
        </ol>
      `,
    },
    {
      id: "lesson-ms-1",
      activityId: "act-ms-1",
      videoUrl: "https://www.youtube.com/embed/bGetqbqDVaA",
      videoDuration: 150,
      estimatedTime: 10,
      contentHtml: `
        <h2>🔢 Counting to 20</h2>
        <ul>
          <li><strong>1-5:</strong> one, two, three, four, five</li>
          <li><strong>6-10:</strong> six, seven, eight, nine, ten</li>
          <li><strong>11-15:</strong> eleven, twelve, thirteen, fourteen, fifteen</li>
          <li><strong>16-20:</strong> sixteen, seventeen, eighteen, nineteen, twenty</li>
        </ul>
        <p>Watch the video and count along! 🎵</p>
      `,
    },
    {
      id: "lesson-2",
      activityId: "act-lesson-2",
      videoUrl: "https://www.youtube.com/embed/VzRoo-XWk10",
      videoDuration: 180,
      estimatedTime: 15,
      contentHtml: `
        <h2>🏫 In the Classroom — Vocabulary</h2>
        <ul>
          <li><strong>School bag</strong> 🎒 — Cặp sách</li>
          <li><strong>Pencil</strong> ✏️ — Bút chì</li>
          <li><strong>Ruler</strong> 📏 — Thước kẻ</li>
          <li><strong>Book</strong> 📖 — Sách</li>
        </ul>
        <p>Look around your classroom. Can you find these items?</p>
      `,
    },
  ]) {
    await db.insert(lessons).values(l).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 7. QUIZ + QUESTIONS + OPTIONS
  // ═══════════════════════════════════════════════════════
  await db
    .insert(quizzes)
    .values({
      id: "vocabulary-quiz",
      activityId: "act-eng-4",
      title: "English Vocabulary Quiz — Lesson 2 🏆",
      description:
        "Bài trắc nghiệm kiểm tra từ vựng Tuần 34 — Daily Routines & Actions. Các con làm bài trong 10 phút nhé!",
      timeLimit: 600,
      maxAttempts: 2,
      passingGrade: 50.0,
      visible: true,
    })
    .onConflictDoNothing();

  for (const q of [
    {
      id: "q-1",
      quizId: "vocabulary-quiz",
      type: "multiple_choice",
      text: "What does this picture show? 🪥 (Hành động buổi sáng nào đây?)",
      points: 4.0,
      sortOrder: 1,
      explanation: "Brush teeth 🦷 = Đánh răng. We brush our teeth every morning!",
    },
    {
      id: "q-2",
      quizId: "vocabulary-quiz",
      type: "true_false",
      text: '"May I go out?" means "Em xin phép ra ngoài" — True or False?',
      points: 3.0,
      sortOrder: 2,
      explanation: '"May I go out?" = "Em xin phép ra ngoài ạ?" — Đúng rồi! 👍',
    },
    {
      id: "q-3",
      quizId: "vocabulary-quiz",
      type: "short_answer",
      text: "Fill in the blank: I go to ______ every morning. 🎒",
      points: 3.0,
      sortOrder: 3,
      explanation: 'The correct answer is "school". I go to school every morning!',
    },
  ]) {
    await db.insert(questions).values(q).onConflictDoNothing();
  }

  for (const o of [
    { id: "opt-1", questionId: "q-1", text: "Brush teeth 🦷", isCorrect: true, sortOrder: 1 },
    { id: "opt-2", questionId: "q-1", text: "Wash face 🧼", isCorrect: false, sortOrder: 2 },
    { id: "opt-3", questionId: "q-1", text: "Go to bed 🛌", isCorrect: false, sortOrder: 3 },
    { id: "opt-4", questionId: "q-2", text: "ĐÚNG 👍", isCorrect: true, sortOrder: 1 },
    { id: "opt-5", questionId: "q-2", text: "SAI 👎", isCorrect: false, sortOrder: 2 },
    { id: "opt-6", questionId: "q-3", text: "school", isCorrect: true, sortOrder: 1 },
  ]) {
    await db.insert(questionOptions).values(o).onConflictDoNothing();
  }

  // Quiz 2: School Items (act-eng-8)
  await db
    .insert(quizzes)
    .values({
      id: "school-items-quiz",
      activityId: "act-eng-8",
      title: "Quiz: School Items 🏫",
      description: "Kiểm tra từ vựng về đồ dùng học tập trong lớp.",
      timeLimit: 300,
      maxAttempts: 3,
      passingGrade: 50.0,
      visible: true,
    })
    .onConflictDoNothing();

  for (const q of [
    {
      id: "q-si-1", quizId: "school-items-quiz", type: "multiple_choice",
      text: 'What is this? ✏️ (Đây là vật dụng gì?)',
      points: 3.0, sortOrder: 1, explanation: "Pencil = Bút chì ✏️",
    },
    {
      id: "q-si-2", quizId: "school-items-quiz", type: "true_false",
      text: '"Book" nghĩa là "Cặp sách" — Đúng hay Sai?',
      points: 3.0, sortOrder: 2, explanation: '"Book" = Sách 📖, "School bag" = Cặp sách 🎒',
    },
  ]) {
    await db.insert(questions).values(q).onConflictDoNothing();
  }
  for (const o of [
    { id: "opt-si-1", questionId: "q-si-1", text: "Pencil ✏️", isCorrect: true, sortOrder: 1 },
    { id: "opt-si-2", questionId: "q-si-1", text: "Ruler 📏", isCorrect: false, sortOrder: 2 },
    { id: "opt-si-3", questionId: "q-si-1", text: "Eraser 🧽", isCorrect: false, sortOrder: 3 },
    { id: "opt-si-4", questionId: "q-si-2", text: "ĐÚNG 👍", isCorrect: false, sortOrder: 1 },
    { id: "opt-si-5", questionId: "q-si-2", text: "SAI 👎", isCorrect: true, sortOrder: 2 },
  ]) {
    await db.insert(questionOptions).values(o).onConflictDoNothing();
  }

  // Quiz 3: Number Recognition (act-ms-2)
  await db
    .insert(quizzes)
    .values({
      id: "number-quiz",
      activityId: "act-ms-2",
      title: "Quiz: Number Recognition 🔢",
      description: "Bé nhận biết các số từ 1 đến 20.",
      timeLimit: 300,
      maxAttempts: 3,
      passingGrade: 50.0,
      visible: true,
    })
    .onConflictDoNothing();

  for (const q of [
    {
      id: "q-nr-1", quizId: "number-quiz", type: "multiple_choice",
      text: "How many fingers do you have on one hand? 🖐️",
      points: 3.0, sortOrder: 1, explanation: "We have 5 fingers on one hand!",
    },
    {
      id: "q-nr-2", quizId: "number-quiz", type: "short_answer",
      text: "Write the number: fifteen = ___",
      points: 3.0, sortOrder: 2, explanation: "fifteen = 15",
    },
  ]) {
    await db.insert(questions).values(q).onConflictDoNothing();
  }
  for (const o of [
    { id: "opt-nr-1", questionId: "q-nr-1", text: "5", isCorrect: true, sortOrder: 1 },
    { id: "opt-nr-2", questionId: "q-nr-1", text: "10", isCorrect: false, sortOrder: 2 },
    { id: "opt-nr-3", questionId: "q-nr-1", text: "3", isCorrect: false, sortOrder: 3 },
    { id: "opt-nr-4", questionId: "q-nr-2", text: "15", isCorrect: true, sortOrder: 1 },
  ]) {
    await db.insert(questionOptions).values(o).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 8. ASSIGNMENT
  // ═══════════════════════════════════════════════════════
  await db
    .insert(assignments)
    .values({
      id: "assign-1",
      activityId: "act-assign-1",
      dueDate: daysFromNow(3),
      cutoffDate: daysFromNow(5),
      maxFileSize: 10485760,
      allowedFileTypes: "mp3,wav,m4a,png,jpg,pdf,docx",
      maxGrade: 10.0,
      submissionType: "both",
      allowResubmit: true,
    })
    .onConflictDoNothing();

  await db
    .insert(assignments)
    .values({
      id: "assign-eng-7",
      activityId: "act-eng-7",
      dueDate: daysFromNow(7),
      cutoffDate: daysFromNow(10),
      maxFileSize: 10485760,
      allowedFileTypes: "png,jpg,pdf",
      maxGrade: 10.0,
      submissionType: "both",
      allowResubmit: true,
    })
    .onConflictDoNothing();

  await db
    .insert(assignments)
    .values({
      id: "assign-ms-3",
      activityId: "act-ms-3",
      dueDate: daysFromNow(5),
      cutoffDate: daysFromNow(7),
      maxFileSize: 10485760,
      allowedFileTypes: "png,jpg,pdf,docx",
      maxGrade: 10.0,
      submissionType: "both",
      allowResubmit: false,
    })
    .onConflictDoNothing();

  // ═══════════════════════════════════════════════════════
  // 9. ENROLLMENTS
  // ═══════════════════════════════════════════════════════
  for (const e of [
    { id: "enroll-john-english", userId: "teacher-john-id", courseId: "english-1", role: "teacher" },
    { id: "enroll-minh-ms", userId: "teacher-minh-id", courseId: "maths-science-1", role: "teacher" },
    { id: "enroll-khang-english", userId: "khang-id", courseId: "english-1", role: "student" },
    { id: "enroll-khang-ms", userId: "khang-id", courseId: "maths-science-1", role: "student" },
    { id: "enroll-an-english", userId: "an-id", courseId: "english-1", role: "student" },
    { id: "enroll-bao-english", userId: "bao-id", courseId: "english-1", role: "student" },
    { id: "enroll-chi-ms", userId: "chi-id", courseId: "maths-science-1", role: "student" },
    { id: "enroll-duc-ms", userId: "duc-id", courseId: "maths-science-1", role: "student" },
  ]) {
    await db.insert(enrollments).values({ ...e, status: "active" }).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 10. ACTIVITY COMPLETIONS (for khang-id)
  // ═══════════════════════════════════════════════════════
  for (const activityId of ["act-lesson-1", "act-eng-2", "act-ms-1"]) {
    await db
      .insert(activityCompletion)
      .values({ id: `comp-khang-${activityId}`, userId: "khang-id", activityId, status: "complete" })
      .onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 11. QUIZ ATTEMPT (graded demo for gradebook)
  // ═══════════════════════════════════════════════════════
  await db
    .insert(quizAttempts)
    .values({
      id: "demo-attempt-1",
      quizId: "vocabulary-quiz",
      userId: "khang-id",
      attemptNumber: 1,
      status: "submitted",
      startedAt: hoursAgo(2),
      finishedAt: hoursAgo(1.5),
      score: 100.0,
      pointsEarned: 10.0,
      maxScore: 10.0,
    })
    .onConflictDoNothing();

  // Quiz responses for the demo attempt
  for (const r of [
    { id: "demo-resp-1", attemptId: "demo-attempt-1", questionId: "q-1", selectedOptionIds: "opt-1", isCorrect: true, pointsEarned: 4.0 },
    { id: "demo-resp-2", attemptId: "demo-attempt-1", questionId: "q-2", selectedOptionIds: "opt-4", isCorrect: true, pointsEarned: 3.0 },
    { id: "demo-resp-3", attemptId: "demo-attempt-1", questionId: "q-3", textResponse: "school", isCorrect: true, pointsEarned: 3.0 },
  ]) {
    await db.insert(quizResponses).values(r).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 12. ASSIGNMENT SUBMISSION (graded demo for gradebook)
  // ═══════════════════════════════════════════════════════
  await db
    .insert(submissions)
    .values({
      id: "demo-sub-1",
      assignmentId: "assign-1",
      userId: "khang-id",
      status: "graded",
      textResponse: "Hello Teacher John, this is my pronunciation homework record.",
      submittedAt: hoursAgo(24),
      grade: 9.0,
      feedback: "Khang phát âm từ vựng rất chuẩn và rõ ràng. Cố gắng phát huy con nhé! 🌟",
      gradedBy: "teacher-john-id",
      gradedAt: new Date(),
    })
    .onConflictDoNothing();

  // ═══════════════════════════════════════════════════════
  // 13. CHAT
  // ═══════════════════════════════════════════════════════
  await db
    .insert(chatRooms)
    .values({ id: "room-1", title: "Teacher John & Khang", type: "direct" })
    .onConflictDoNothing();

  for (const m of [
    { id: "member-1", chatRoomId: "room-1", userId: "khang-id" },
    { id: "member-2", chatRoomId: "room-1", userId: "teacher-john-id" },
  ]) {
    await db.insert(chatRoomMembers).values(m).onConflictDoNothing();
  }

  for (const msg of [
    {
      id: "m-1",
      chatRoomId: "room-1",
      senderId: "teacher-john-id",
      messageText: "Chào Khang! Tuần này con học từ vựng đầy đủ và làm bài trắc nghiệm rất tốt nhé! 🌟",
      sentAt: hoursAgo(2),
    },
    {
      id: "m-2",
      chatRoomId: "room-1",
      senderId: "khang-id",
      messageText: "Con cảm ơn thầy John ạ! Con sẽ cố gắng học bài thật ngoan.",
      sentAt: hoursAgo(1.8),
    },
    {
      id: "m-3",
      chatRoomId: "room-1",
      senderId: "teacher-john-id",
      messageText: "Tốt lắm con. Khi nào làm xong bài tập ghi âm hội thoại, con gửi file lên hệ thống để thầy chấm điểm nhé! 👍",
      sentAt: hoursAgo(1),
    },
  ]) {
    await db.insert(chatMessages).values(msg).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 14. CALENDAR EVENTS (current month)
  // ═══════════════════════════════════════════════════════
  for (const ev of [
    {
      id: "event-1",
      courseId: "english-1",
      title: "🎒 Giờ học Online trực tuyến với Teacher John",
      eventType: "live_class",
      eventDate: thisMonth(10, 9, 0),
    },
    {
      id: "event-2",
      courseId: "english-1",
      title: "📝 Hạn nộp: Bài tập ghi âm hội thoại",
      eventType: "deadline",
      eventDate: thisMonth(15, 23, 59),
    },
    {
      id: "event-3",
      courseId: "english-1",
      title: "🏆 Làm bài trắc nghiệm Từ vựng Tuần 35",
      eventType: "deadline",
      eventDate: thisMonth(20, 21, 0),
    },
    {
      id: "event-4",
      courseId: "english-1",
      title: "🎉 Lễ hội Halloween School Festival",
      eventType: "holiday",
      eventDate: thisMonth(28, 8, 0),
    },
  ]) {
    await db.insert(calendarEvents).values(ev).onConflictDoNothing();
  }

  // ═══════════════════════════════════════════════════════
  // 15. PARENT-STUDENT LINK
  // ═══════════════════════════════════════════════════════
  await db
    .insert(parentStudentLinks)
    .values({
      id: "parent-link-1",
      parentId: "parent-id",
      studentId: "khang-id",
      relationship: "father",
    })
    .onConflictDoNothing();

  // ═══════════════════════════════════════════════════════
  // DONE
  // ═══════════════════════════════════════════════════════
  console.log("=".repeat(50));
  console.log("GELA LMS — Seed complete!");
  console.log(`  Users:        ${userSeed.length}`);
  console.log(`  Courses:      2`);
  console.log(`  Sections:     3`);
  console.log(`  Activities:   11`);
  console.log(`  Lessons:      5`);
  console.log(`  Quizzes:      3`);
  console.log(`  Assignments:  3 (1 graded submission)`);
  console.log(`  Chat rooms:   1 (3 messages)`);
  console.log(`  Calendar:     4 events`);
  console.log(`  Parent link:  1`);
  console.log("-".repeat(50));
  console.log(`  Password:     ${DEFAULT_PASSWORD}`);
  console.log(`  Login:        demo.khang@gela.edu.vn / ${DEFAULT_PASSWORD}`);
  console.log(`  Parent:       demo.parent@gela.edu.vn / ${DEFAULT_PASSWORD}`);
  console.log(`  Teacher:      demo.john@gela.edu.vn / ${DEFAULT_PASSWORD}`);
  console.log(`  Admin:        demo.admin@gela.edu.vn / ${DEFAULT_PASSWORD}`);
  console.log("=".repeat(50));
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
