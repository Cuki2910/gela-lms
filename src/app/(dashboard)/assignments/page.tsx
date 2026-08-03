import { redirect } from 'next/navigation';

import { AssignmentManager } from '@/features/assignments/components/assignment-manager';
import { getAssignmentManagerData } from '@/features/assignments/queries';
import { requireUser } from '@/server/auth/session';

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  const user = await requireUser();
  const data = await getAssignmentManagerData(user.id);

  if (!data.courses.length) redirect('/courses');

  const { courseId } = await searchParams;

  return (
    <AssignmentManager
      {...data}
      initialCourseId={courseId}
      locale={user.locale}
      timezone={user.timezone}
    />
  );
}
