import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { liveClassSchema } from '../src/features/calendar/validators.ts';

assert.equal(liveClassSchema.safeParse({
  courseId: 'course-1', title: 'Live class', meetingUrl: 'https://meet.google.com/abc', providerId: 'google-meet', eventDate: '2026-07-22T10:00', meetingDurationMinutes: '90',
}).success, true);
assert.equal(liveClassSchema.safeParse({
  courseId: 'course-1', title: 'Live class', meetingUrl: 'http://meet.example', eventDate: 'bad', meetingDurationMinutes: '5',
}).success, false);

const actions = readFileSync('src/features/calendar/actions.ts', 'utf8');
const join = readFileSync('src/app/api/live-classes/[eventId]/join/route.ts', 'utf8');
const recording = readFileSync('src/app/api/live-classes/[eventId]/recording/route.ts', 'utf8');
assert.match(actions, /getVirtualClassProvider\(parsed\.data\.providerId\)/);
assert.match(actions, /meetingStatus: 'scheduled'/);
assert.match(join, /activeEnrollmentCondition\(\)/);
assert.match(join, /meetingStatus: 'started'/);
assert.match(recording, /recordingExpiresAt && event\.recordingExpiresAt <= new Date\(\)/);
assert.match(recording, /url\.protocol !== 'https:'/);
console.log('live class checks passed');
