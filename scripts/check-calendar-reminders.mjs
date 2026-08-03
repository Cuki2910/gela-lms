import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { isCalendarReminderOffsets, parseCalendarReminderOffsets } from '../src/features/calendar/reminder-offsets.ts';

assert.equal(isCalendarReminderOffsets('1440,60'), true);
assert.equal(isCalendarReminderOffsets('60,60'), false);
assert.equal(isCalendarReminderOffsets('0,60'), false);
assert.equal(isCalendarReminderOffsets('10081'), false);
assert.deepEqual(parseCalendarReminderOffsets('60,1440'), [1440, 60]);
assert.deepEqual(parseCalendarReminderOffsets('bad'), [1440, 60]);

const [reminders, actions, route] = await Promise.all([
  readFile('src/features/calendar/reminders.ts', 'utf8'),
  readFile('src/features/operations/actions.ts', 'utf8'),
  readFile('src/app/api/jobs/calendar-reminders/route.ts', 'utf8'),
]);
assert.match(reminders, /calendar_reminder_offsets/);
assert.match(reminders, /calendarReminderDeliveries/);
assert.match(actions, /isCalendarReminderOffsets/);
assert.match(route, /CRON_SECRET/);
console.log('calendar reminder checks passed');
