import { createHmac, timingSafeEqual } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { logAudit } from '@/server/audit/log';
import { db } from '@/server/db';
import { calendarEvents } from '@/server/db/schema/calendar';

const payloadSchema = z.object({
  eventId: z.string().regex(/^[a-f0-9]{32}$/),
  providerId: z.string().regex(/^[a-f0-9]{32}$/),
  status: z.enum(['scheduled', 'started', 'ended', 'cancelled']),
  error: z.string().trim().min(1).max(500).nullable().optional(),
});

function isValidSignature(body: string, signature: string | null) {
  const secret = process.env.VIRTUAL_CLASS_WEBHOOK_SECRET;
  const received = signature?.replace(/^sha256=/, '') ?? '';
  if (!secret || !/^[a-f0-9]{64}$/i.test(received)) return false;
  const expected = createHmac('sha256', secret).update(body).digest('hex');
  return timingSafeEqual(Buffer.from(received, 'hex'), Buffer.from(expected, 'hex'));
}

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await request.text();
  if (!isValidSignature(body, request.headers.get('x-gela-signature'))) return Response.json({ error: 'unauthorized' }, { status: 401 });
  let payload: unknown;
  try { payload = JSON.parse(body); } catch { return Response.json({ error: 'invalid_payload' }, { status: 400 }); }
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: 'invalid_payload' }, { status: 400 });

  const event = await db.select({ id: calendarEvents.id }).from(calendarEvents).where(and(
    eq(calendarEvents.id, parsed.data.eventId),
    eq(calendarEvents.meetingProviderId, parsed.data.providerId),
    eq(calendarEvents.eventType, 'live_class'),
  )).get();
  if (!event) return Response.json({ error: 'not_found' }, { status: 404 });

  await db.update(calendarEvents).set({ meetingStatus: parsed.data.status, meetingError: parsed.data.error ?? null }).where(eq(calendarEvents.id, event.id));
  await logAudit(null, 'live_class.webhook_status_updated', 'calendar_event', event.id, { providerId: parsed.data.providerId, status: parsed.data.status, error: parsed.data.error ?? null });
  return Response.json({ ok: true });
}
