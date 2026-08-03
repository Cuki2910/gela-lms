import { CourseAttendancePage } from '@/features/attendance/components/course-attendance-page';

export default async function AttendancePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ courseId }, { date }] = await Promise.all([params, searchParams]);
  return <CourseAttendancePage courseId={courseId} date={date} />;
}
