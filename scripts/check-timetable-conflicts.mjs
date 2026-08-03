import assert from 'node:assert/strict';
import { timeRangesOverlap } from '../src/features/calendar/conflicts.ts';
import { readFileSync } from 'node:fs';

const start = new Date('2026-08-01T09:00:00+07:00');
assert.equal(timeRangesOverlap(start, 60, new Date('2026-08-01T09:30:00+07:00'), 60), true);
assert.equal(timeRangesOverlap(start, 60, new Date('2026-08-01T10:00:00+07:00'), 60), false);
assert.equal(timeRangesOverlap(start, 60, new Date('2026-08-01T08:00:00+07:00'), 60), false);
console.log('timetable conflict checks passed');

const actions = readFileSync('src/features/calendar/actions.ts', 'utf8');
assert.match(actions, /findTimetableConflict/);
assert.match(actions, /teacherId/);
assert.match(actions, /homeroomId/);
assert.match(actions, /room/);
assert.match(actions, /createTimetableEventAction/);

assert.match(actions, /updateTimetableEventAction/);
assert.match(actions, /changeReason/);
assert.match(actions, /notifyTimetableChange/);
assert.match(actions, /notificationStatus/);
assert.match(actions, /timetable\.cancelled/);
assert.match(actions, /meetingStatus: 'cancelled'/);
