import assert from 'node:assert/strict';

import { buildAdminSummaryCsv } from '../src/features/dashboard/report-export.ts';

const csv = buildAdminSummaryCsv({
  totalUsers: 1,
  activeUsers: 1,
  totalCourses: 2,
  visibleCourses: 1,
  hiddenCourses: 1,
  totalEvents: 3,
  totalLiveClasses: 2,
  activeLiveClasses: 1,
  totalParentLinks: 4,
  totalSubmissions: 5,
  pendingSubmissions: 2,
  totalCompletions: 6,
  roles: [{ role: 'admin"review', count: 1 }],
  statuses: [{ status: 'active', count: 1 }],
}, new Date('2026-07-21T00:00:00.000Z'));

assert.match(csv, /^\uFEFF"Thời điểm xuất","2026-07-21T00:00:00.000Z"/);
assert.match(csv, /"Vai trò: admin""review","1"/);

assert.match(csv, /"Live classes","2"/);
console.log('admin report export checks passed');
