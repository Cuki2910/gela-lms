'use server';

import { and, eq, gt, inArray, isNull, or } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { generateId } from '@/lib/crypto';
import { requireUser } from '@/server/auth/session';
import { logAudit } from '@/server/audit/log';
import { db } from '@/server/db';
import { attendanceHistory, attendanceRecords, attendanceSessions } from '@/server/db/schema/attendance';
import { parentStudentLinks } from '@/server/db/schema/parent_child';
import { createNotifications } from '@/features/notifications/actions';
import { sendEmail } from '@/server/email/send-email';
import { users } from '@/server/db/schema/users';
import { requireCourseRole } from '@/features/courses/access';

import { getActiveCourseStudents } from './queries';
import { attendanceStatusSchema, attendanceSubmissionSchema } from './validators';

export async function saveAttendanceAction(formData: FormData) {
  const actor = await requireUser();
  const parsed = attendanceSubmissionSchema.safeParse({
    courseId: formData.get('courseId'),
    attendanceDate: formData.get('attendanceDate'),
    intent: formData.get('intent'),
  });
  if (!parsed.success) redirect('/courses');

  const { attendanceDate, courseId, intent } = parsed.data;
  await requireCourseRole(actor.id, courseId, ['teacher'], 'attendance.write');
  const students = await getActiveCourseStudents(courseId);
  if (students.length === 0) redirect(`/courses/${courseId}/attendance?date=${attendanceDate}`);

  const entries: Array<{ studentId: string; status: 'present' | 'absent' | 'late' | 'excused' | 'leave' | 'other' }> = [];
  for (const student of students) {
    const status = attendanceStatusSchema.safeParse(formData.get(`status:${student.id}`));
    if (!status.success) redirect(`/courses/${courseId}/attendance?date=${attendanceDate}`);
    entries.push({ studentId: student.id, status: status.data });
  }

  const existingSession = await db.query.attendanceSessions.findFirst({
    where: and(eq(attendanceSessions.courseId, courseId), eq(attendanceSessions.attendanceDate, attendanceDate)),
  });
  const now = new Date();
  const confirmed = intent === 'confirm' || existingSession?.status === 'confirmed';
  const sessionId = existingSession?.id ?? generateId();

  await db.transaction(async (transaction) => {
    if (existingSession) {
      await transaction.update(attendanceSessions).set({
        status: confirmed ? 'confirmed' : 'draft',
        confirmedBy: confirmed ? actor.id : existingSession.confirmedBy,
        confirmedAt: confirmed ? now : existingSession.confirmedAt,
        updatedAt: now,
      }).where(eq(attendanceSessions.id, sessionId));
    } else {
      await transaction.insert(attendanceSessions).values({
        id: sessionId,
        courseId,
        attendanceDate,
        status: confirmed ? 'confirmed' : 'draft',
        createdBy: actor.id,
        confirmedBy: confirmed ? actor.id : null,
        confirmedAt: confirmed ? now : null,
        createdAt: now,
        updatedAt: now,
      });
    }

    const existingRecords = existingSession
      ? await transaction.select().from(attendanceRecords).where(eq(attendanceRecords.sessionId, sessionId)).all()
      : [];
    const existingByStudentId = new Map(existingRecords.map((record) => [record.studentId, record]));

    for (const entry of entries) {
      const existingRecord = existingByStudentId.get(entry.studentId);
      if (existingRecord?.status === entry.status) continue;

      const recordId = existingRecord?.id ?? generateId();
      if (existingRecord) {
        await transaction.update(attendanceRecords).set({ status: entry.status, updatedBy: actor.id, updatedAt: now })
          .where(eq(attendanceRecords.id, recordId));
      } else {
        await transaction.insert(attendanceRecords).values({
          id: recordId,
          sessionId,
          studentId: entry.studentId,
          status: entry.status,
          updatedBy: actor.id,
          updatedAt: now,
        });
      }

      await transaction.insert(attendanceHistory).values({
        id: generateId(),
        recordId,
        previousStatus: existingRecord?.status ?? null,
        nextStatus: entry.status,
        changedBy: actor.id,
        changedAt: now,
      });
    }
  });

  await logAudit(actor.id, confirmed ? 'attendance.confirmed' : 'attendance.saved', 'attendance_session', sessionId, {
    courseId,
    attendanceDate,
  });
  if (confirmed) {
    const absentStudentIds = entries.filter((entry) => entry.status === 'absent').map((entry) => entry.studentId);
    if (absentStudentIds.length > 0) {
      const parents = await db.select({ parentId: parentStudentLinks.parentId, email: users.email }).from(parentStudentLinks).innerJoin(users, eq(parentStudentLinks.parentId, users.id))
        .where(and(inArray(parentStudentLinks.studentId, absentStudentIds), eq(parentStudentLinks.approved, true), or(isNull(parentStudentLinks.expiresAt), gt(parentStudentLinks.expiresAt, new Date())))).all();
      await createNotifications(parents.map((parent) => parent.parentId), 'Absence confirmed', `Attendance absence was confirmed for ${attendanceDate}.`, 'alert');
      await Promise.all(parents.filter((parent) => parent.email).map((parent) => sendEmail({ to: parent.email!, subject: 'GELA attendance absence confirmed', text: `Attendance absence was confirmed for ${attendanceDate}.` })));
    }
  }
  revalidatePath(`/courses/${courseId}/attendance`);
  redirect(`/courses/${courseId}/attendance?date=${attendanceDate}`);
}
