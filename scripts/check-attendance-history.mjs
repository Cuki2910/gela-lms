import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [queries, parentQueries, parentPage, dashboard, coursePage] = await Promise.all([
  readFile('src/features/attendance/queries.ts', 'utf8'),
  readFile('src/features/parent/queries.ts', 'utf8'),
  readFile('src/app/(dashboard)/parent/page.tsx', 'utf8'),
  readFile('src/features/parent/components/parent-dashboard.tsx', 'utf8'),
  readFile('src/features/attendance/components/course-attendance-page.tsx', 'utf8'),
]);
assert.match(queries, /getStudentCourseAttendance[\s\S]*attendanceSessions\.status, 'confirmed'/);
assert.match(queries, /getStudentAttendanceSummary[\s\S]*attendanceSessions\.status, 'confirmed'/);
assert.match(queries, /export async function getStudentAttendanceHistory/);
assert.match(parentQueries, /getStudentAttendanceHistory\(studentId\)/);
assert.match(parentPage, /attendanceHistory: reportCard\.attendanceHistory/);
assert.match(dashboard, /activeReportCard\.attendanceHistory\.map/);
assert.match(coursePage, /getStudentCourseAttendance\(courseId, user\.id\)/);
console.log('attendance history checks passed');
