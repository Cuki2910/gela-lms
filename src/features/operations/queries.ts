import 'server-only';

import { desc } from 'drizzle-orm';
import { db } from '@/server/db';
import { appSettings, backgroundJobs } from '@/server/db/schema/operations';

export async function getOperationsDashboard() {
  const [settings, jobs] = await Promise.all([db.select().from(appSettings).all(), db.select().from(backgroundJobs).orderBy(desc(backgroundJobs.updatedAt)).limit(100).all()]);
  return { settings, jobs, failedJobs: jobs.filter((job) => job.status === 'failed').length, updatedAt: new Date() };
}
