import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { attendanceDateSchema, attendanceStatusSchema } from '../src/features/attendance/validators.ts';

assert.equal(attendanceStatusSchema.parse('present'), 'present');
assert.equal(attendanceStatusSchema.parse('leave'), 'leave');
assert.equal(attendanceStatusSchema.parse('other'), 'other');
assert.equal(attendanceDateSchema.parse('2026-07-21'), '2026-07-21');
assert.equal(attendanceDateSchema.safeParse('2026-02-30').success, false);
assert.equal(attendanceStatusSchema.safeParse('remote').success, false);

const actions = readFileSync('src/features/attendance/actions.ts', 'utf8');
const schema = readFileSync('src/server/db/schema/attendance.ts', 'utf8');
assert.match(actions, /requireCourseRole\(actor\.id, courseId, \['teacher'\], 'attendance\.write'\)/);
assert.match(actions, /eq\(attendanceSessions\.courseId, courseId\)/);
assert.match(actions, /confirmed \? 'confirmed' : 'draft'/);
assert.match(actions, /attendanceHistory/);
assert.match(schema, /attendance_records_session_student_idx/);
console.log('attendance checks passed');
