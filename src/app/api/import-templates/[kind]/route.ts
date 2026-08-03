import { hasCapability } from '@/server/auth/authorization';
import { getCurrentUser } from '@/server/auth/session';

export const dynamic = 'force-dynamic';

const templates = {
  users: { capability: 'user.write', header: 'name,email,password,roleId,campusCode' },
  classes: { capability: 'academic.write', header: 'campusCode,name,capacity,teacherEmail' },
  courses: { capability: 'course.create', header: 'title,description,campusId' },
  enrollments: { capability: 'course.write', header: 'courseId,email,role,status,effectiveFrom,effectiveUntil' },
  groups: { capability: 'course.write', header: 'courseId,groupName,email' },
  timetable: { capability: 'calendar.write', header: 'courseId,title,eventDate,teacherId,homeroomId,room,meetingDurationMinutes' },
  grades: { capability: 'grade.write', header: 'activityId,email,score,feedback' },
} as const;

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await getCurrentUser();
  const { kind } = await params;
  const template = templates[kind as keyof typeof templates];
  if (!template) return Response.json({ error: 'unknown_template' }, { status: 404 });
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!await hasCapability(template.capability)) return Response.json({ error: 'forbidden' }, { status: 403 });
  return new Response(`\uFEFF${template.header}\n`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="gela-${kind}-import-template.csv"`, 'Cache-Control': 'private, no-store' } });
}
