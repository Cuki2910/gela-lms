import { z } from 'zod';

const optionalId = z.string().trim().max(64).transform((value) => value || undefined);
const optionalText = z.string().trim().max(120).transform((value) => value || undefined);

export const liveClassSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(160),
  meetingUrl: z.url().startsWith('https://'),
  providerId: z.string().trim().min(1).max(64),
  eventDate: z.coerce.date(),
  meetingDurationMinutes: z.coerce.number().int().min(15).max(480),
});

export const timetableEventSchema = z.object({
  courseId: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(160),
  eventDate: z.coerce.date(),
  meetingDurationMinutes: z.coerce.number().int().min(15).max(480),
  teacherId: optionalId,
  homeroomId: optionalId,
  room: optionalText,
});
