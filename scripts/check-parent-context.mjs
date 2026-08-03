import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [queries, page, dashboard] = await Promise.all([
  readFile('src/features/parent/queries.ts', 'utf8'),
  readFile('src/app/(dashboard)/parent/page.tsx', 'utf8'),
  readFile('src/features/parent/components/parent-dashboard.tsx', 'utf8'),
]);
assert.match(queries, /eq\(parentStudentLinks\.approved, true\)/);
assert.match(queries, /gt\(parentStudentLinks\.expiresAt, new Date\(\)\)/);
assert.match(page, /students\.map\(async \(student\) => \[student\.id, await getStudentReportCard/);
assert.match(dashboard, /const activeReportCard = reportCards\[selectedStudentId\]/);
assert.match(dashboard, /activeReportCard\.grades/);
assert.match(dashboard, /activeReportCard\.progress/);
assert.match(dashboard, /activeReportCard\.attendanceHistory/);
assert.match(dashboard, /activeReportCard\.upcomingEvents/);
assert.match(queries, /getCalendarEventsForUser\(studentId\)/);
assert.match(queries, /getStudentGradesSummary\(studentId\)/);
assert.match(queries, /getStudentAttendanceSummary\(studentId\)/);
console.log('parent context checks passed');

assert.match(queries, /getStudentReportCard\(parentId: string, studentId: string\)/);
assert.match(queries, /eq\(parentStudentLinks\.parentId, parentId\).*eq\(parentStudentLinks\.studentId, studentId\)/s);
