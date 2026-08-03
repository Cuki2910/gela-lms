import assert from 'node:assert/strict';
import { formatDateTime, parseDateTimeLocal, toDateTimeLocal } from '../src/lib/date-time.ts';

const date = parseDateTimeLocal('2026-07-21T09:30', 'Asia/Ho_Chi_Minh');
assert.equal(date?.toISOString(), '2026-07-21T02:30:00.000Z');
assert.equal(toDateTimeLocal(date, 'Asia/Ho_Chi_Minh'), '2026-07-21T09:30');
assert.equal(formatDateTime(date, 'en-US', 'Asia/Ho_Chi_Minh').includes('9:30'), true);
assert.equal(parseDateTimeLocal('invalid', 'Asia/Ho_Chi_Minh'), null);

const timestamp = new Date('2026-07-21T02:30:00.000Z');
assert.equal(
  formatDateTime(JSON.parse(JSON.stringify(timestamp)), 'en-US', 'Asia/Ho_Chi_Minh'),
  formatDateTime(timestamp, 'en-US', 'Asia/Ho_Chi_Minh'),
);
assert.equal(formatDateTime('not-a-date', 'en-US', 'Asia/Ho_Chi_Minh'), '—');
console.log('date-time checks passed');
