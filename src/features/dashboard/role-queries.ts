import "server-only";

import { and, eq, inArray, isNull } from "drizzle-orm";

import { getCalendarEventsForUser } from "@/features/calendar/queries";
import { getEnrolledCourses } from "@/features/courses/queries";
import { getStudentGradesSummary } from "@/features/gradebook/queries";
import { getParentStudents } from "@/features/parent/queries";
import { db } from "@/server/db";
import { assignments, submissions } from "@/server/db/schema/assignments";
import { calendarEvents } from "@/server/db/schema/calendar";
import { courses, courseSections, enrollments } from "@/server/db/schema/courses";
import { activities, activityCompletion } from "@/server/db/schema/lessons";
import { parentStudentLinks } from "@/server/db/schema/parent_child";
import { users } from "@/server/db/schema/users";
import { activeEnrollmentCondition } from '@/features/courses/enrollment-access';

export async function getParentDashboard(parentId: string, selectedStudentId?: string) {
  const students = await getParentStudents(parentId);
  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? students[0] ?? null;
  if (!selectedStudent) {
    return { students, selectedStudent: null, courses: [], grades: [], events: [] };
  }

  const [coursesForStudent, grades, events] = await Promise.all([
    getEnrolledCourses(selectedStudent.id),
    getStudentGradesSummary(selectedStudent.id),
    getCalendarEventsForUser(selectedStudent.id),
  ]);

  return {
    students,
    selectedStudent,
    courses: coursesForStudent,
    grades,
    events: events.slice(0, 5),
  };
}

export async function getTeacherDashboard(teacherId: string) {
  const teacherCourses = await db
    .select({
      id: courses.id,
      title: courses.title,
      description: courses.description,
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(and(eq(enrollments.userId, teacherId), eq(enrollments.role, "teacher"), activeEnrollmentCondition()))
    .all();

  const courseIds = teacherCourses.map((course) => course.id);
  if (courseIds.length === 0) {
    return { courses: [], pendingSubmissions: [], events: [], totalStudents: 0, totalActivities: 0 };
  }

  const activityRowsPromise = db
    .select({ courseId: courseSections.courseId, activityId: activities.id })
    .from(courseSections)
    .innerJoin(activities, eq(activities.sectionId, courseSections.id))
    .where(inArray(courseSections.courseId, courseIds))
    .all()
    .catch((error) => {
      // Counts are supplementary; keep the teacher dashboard usable during a transient database error.
      console.error("Unable to load teacher activity counts", error);
      return [];
    });

  const [studentEnrollments, activityRows, pendingSubmissions, events] = await Promise.all([
    db
      .select({ courseId: enrollments.courseId, studentId: enrollments.userId })
      .from(enrollments)
      .where(and(inArray(enrollments.courseId, courseIds), eq(enrollments.role, "student"), activeEnrollmentCondition()))
      .all(),
    activityRowsPromise,
    db
      .select({
        id: submissions.id,
        assignmentId: submissions.assignmentId,
        submittedAt: submissions.submittedAt,
        studentName: users.name,
        courseTitle: courses.title,
        activityTitle: activities.title,
      })
      .from(submissions)
      .innerJoin(users, eq(submissions.userId, users.id))
      .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
      .innerJoin(activities, eq(assignments.activityId, activities.id))
      .innerJoin(courseSections, eq(activities.sectionId, courseSections.id))
      .innerJoin(courses, eq(courseSections.courseId, courses.id))
      .where(and(inArray(courses.id, courseIds), eq(submissions.status, "submitted")))
      .all(),
    db
      .select({
        id: calendarEvents.id,
        title: calendarEvents.title,
        eventType: calendarEvents.eventType,
        eventDate: calendarEvents.eventDate,
        courseId: calendarEvents.courseId,
      })
      .from(calendarEvents)
      .where(inArray(calendarEvents.courseId, courseIds))
      .orderBy(calendarEvents.eventDate)
      .all(),
  ]);

  const studentsByCourse = new Map<string, number>();
  for (const row of studentEnrollments) {
    studentsByCourse.set(row.courseId, (studentsByCourse.get(row.courseId) ?? 0) + 1);
  }

  const activitiesByCourse = new Map<string, number>();
  for (const row of activityRows) {
    activitiesByCourse.set(row.courseId, (activitiesByCourse.get(row.courseId) ?? 0) + 1);
  }

  return {
    courses: teacherCourses.map((course) => ({
      ...course,
      studentCount: studentsByCourse.get(course.id) ?? 0,
      activityCount: activitiesByCourse.get(course.id) ?? 0,
    })),
    pendingSubmissions: pendingSubmissions.slice(0, 8),
    events: events.slice(0, 5),
    totalStudents: new Set(studentEnrollments.map((row) => row.studentId)).size,
    totalActivities: activityRows.length,
  };
}

export async function getAdminDashboard() {
  const [userRows, courseRows, eventRows, linkRows, submissionRows, completionRows] = await Promise.all([
    db
      .select({ id: users.id, roleId: users.roleId, status: users.status })
      .from(users)
      .where(isNull(users.deletedAt))
      .all(),
    db.select({ id: courses.id, visible: courses.visible }).from(courses).all(),
    db.select({ id: calendarEvents.id, meetingStatus: calendarEvents.meetingStatus, eventType: calendarEvents.eventType }).from(calendarEvents).all(),
    db.select({ id: parentStudentLinks.id }).from(parentStudentLinks).all(),
    db.select({ status: submissions.status }).from(submissions).all(),
    db.select({ id: activityCompletion.id }).from(activityCompletion).all(),
  ]);

  const roles = new Map<string, number>();
  const statuses = new Map<string, number>();
  for (const user of userRows) {
    roles.set(user.roleId ?? "none", (roles.get(user.roleId ?? "none") ?? 0) + 1);
    statuses.set(user.status, (statuses.get(user.status) ?? 0) + 1);
  }

  return {
    totalUsers: userRows.length,
    activeUsers: userRows.filter((user) => user.status === 'active').length,
    totalCourses: courseRows.length,
    visibleCourses: courseRows.filter((course) => course.visible).length,
    hiddenCourses: courseRows.filter((course) => !course.visible).length,
    totalEvents: eventRows.length,
    totalLiveClasses: eventRows.filter((event) => event.eventType === 'live_class').length,
    activeLiveClasses: eventRows.filter((event) => event.meetingStatus === 'started').length,
    updatedAt: new Date(),
    totalParentLinks: linkRows.length,
    totalSubmissions: submissionRows.length,
    pendingSubmissions: submissionRows.filter((submission) => submission.status === 'submitted').length,
    totalCompletions: completionRows.length,
    roles: [...roles.entries()].map(([role, count]) => ({ role, count })),
    statuses: [...statuses.entries()].map(([status, count]) => ({ status, count })),
  };
}

export async function getAdminParentLinks() {
  const [links, userRows] = await Promise.all([
    db.select().from(parentStudentLinks).all(),
    db
      .select({ id: users.id, name: users.name, email: users.email, roleId: users.roleId })
      .from(users)
      .where(isNull(users.deletedAt))
      .all(),
  ]);
  const usersById = new Map(userRows.map((user) => [user.id, user]));

  return links.map((link) => ({
    id: link.id,
    relationship: link.relationship,
    parent: usersById.get(link.parentId) ?? null,
    student: usersById.get(link.studentId) ?? null,
  }));
}
