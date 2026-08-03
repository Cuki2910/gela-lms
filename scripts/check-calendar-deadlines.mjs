import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const queries = await readFile('src/features/calendar/queries.ts', 'utf8');
assert.match(queries, /assignments\.dueDate/);
assert.match(queries, /quizzes\.dueDate/);
assert.match(queries, /eventType: 'deadline'/);
assert.match(queries, /calendarEvents\.eventType.*live_class/);
assert.match(queries, /tags: \[userCalendarTag\(userId\), CALENDAR_TAG\]/);
console.log('calendar deadline checks passed');
