import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');

assert.match(read('src/app/api/v1/users/route.ts'), /const scoped = await getUsers\(\)/);
assert.match(read('src/app/api/v1/users/route.ts'), /hasScopedCapability\('user\.read'\)/);
assert.match(read('src/app/api/users/export/route.ts'), /const rows = await getUsers\(\{ roleId, status \}\)/);
assert.match(read('src/app/api/users/export/route.ts'), /const rows = await getUsers\(\{ roleId, status \}\)/);
assert.match(read('src/app/api/files/[fileId]/route.ts'), /hasCapability\('assignment\.read', file\.courseId\)/);
assert.match(read('src/app/api/live-classes/[eventId]/join/route.ts'), /hasCapability\('live_class\.read', event\.courseId\)/);
assert.match(read('src/app/api/live-classes/[eventId]/recording/route.ts'), /hasCapability\('live_class\.read', event\.courseId\)/);

for (const report of ['completion', 'course-users', 'grades', 'quiz-attempts', 'submissions']) {
  const source = read(`src/app/api/reports/${report}/route.ts`);
  assert.match(source, /getAccessibleReportCourseIds\(courseId\)/);
  assert.match(source, /inArray\(courses\.id, allowedCourseIds\)/);
}

assert.match(read('src/app/api/reports/attendance/route.ts'), /inArray\(attendanceSessions\.courseId, allowedCourseIds\)/);
assert.match(read('src/app/api/reports/virtual-classes/route.ts'), /getAdminLiveClasses\(courseId \?\? undefined, allowedCourseIds\)/);
