import Link from 'next/link';
import { redirect } from 'next/navigation';

import { releaseActivityGradesAction } from '@/features/gradebook/actions';
import { getGradeReleaseActivities } from '@/features/gradebook/release-queries';
import { requireCourseAccess } from '@/features/courses/access';
import { getEnrollment } from '@/features/courses/queries';
import { requireUser } from '@/server/auth/session';

export async function GradeReleasePage({ courseId }: { courseId: string }) {
  const user = await requireUser();
  await requireCourseAccess(user.id, courseId);
  const enrollment = await getEnrollment(user.id, courseId);
  const canRelease = user.roleId === 'admin' || enrollment?.role === 'teacher';
  if (!canRelease) redirect(`/courses/${courseId}`);

  const activities = await getGradeReleaseActivities(courseId);
  return (
    <div className='mx-auto max-w-3xl space-y-6'>
      <div><Link href={`/courses/${courseId}`} className='text-sm font-black text-gela-green'>Back to course</Link><h1 className='mt-1 text-3xl font-black text-slate-900'>Release grades</h1><p className='mt-2 text-sm font-semibold text-slate-500'>Released grades become visible to students and linked parents.</p></div>
      <div className='overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-sm'>
        {activities.map((activity) => (
          <div key={activity.id} className='flex items-center justify-between gap-4 border-b border-slate-100 p-5 last:border-0'>
            <div><p className='font-black text-slate-900'>{activity.title}</p><p className='mt-1 text-xs font-bold uppercase tracking-wide text-slate-400'>{activity.type}</p></div>
            {activity.released ? <span className='rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700'>Released</span> : <form action={releaseActivityGradesAction}><input type='hidden' name='activityId' value={activity.id} /><button className='rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white'>Release</button></form>}
          </div>
        ))}
        {activities.length === 0 ? <p className='p-6 text-sm font-semibold text-slate-500'>No graded activities in this course.</p> : null}
      </div>
    </div>
  );
}
