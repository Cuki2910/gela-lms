import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [route, schema, queries, page] = await Promise.all([
  readFile('src/app/api/webhooks/live-classes/route.ts', 'utf8'),
  readFile('src/server/db/schema/calendar.ts', 'utf8'),
  readFile('src/features/calendar/admin-queries.ts', 'utf8'),
  readFile('src/app/(dashboard)/admin/live-classes/page.tsx', 'utf8'),
]);
assert.match(route, /VIRTUAL_CLASS_WEBHOOK_SECRET/);
assert.match(route, /createHmac\('sha256'/);
assert.match(route, /timingSafeEqual/);
assert.match(route, /z\.enum\(\['scheduled', 'started', 'ended', 'cancelled'\]\)/);
assert.match(route, /meetingError/);
assert.match(route, /logAudit\(null, 'live_class\.webhook_status_updated'/);
assert.match(schema, /meetingError: text\('meeting_error'\)/);
assert.match(queries, /meetingError: calendarEvents\.meetingError/);
assert.match(page, /copy\.error/);
console.log('live class status checks passed');
