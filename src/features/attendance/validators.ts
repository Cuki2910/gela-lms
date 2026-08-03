import { z } from 'zod';

export const attendanceStatusSchema = z.enum(['present', 'absent', 'late', 'excused', 'leave', 'other']);
const isCalendarDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};
export const attendanceDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isCalendarDate);
export const attendanceSubmissionSchema = z.object({
  courseId: z.string().regex(/^[a-f0-9]{32}$/),
  attendanceDate: attendanceDateSchema,
  intent: z.enum(['draft', 'confirm']),
});
