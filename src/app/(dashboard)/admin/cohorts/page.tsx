import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { getAllCourses } from '@/features/courses/queries';
import { createCohortAction, setCohortCourseAction, setCohortMemberAction, syncCohortAction } from '@/features/courses/cohort-actions';
import { getCohorts } from '@/features/courses/cohort-queries';

export default async function CohortsPage() {
  await requireCapability('user.write');
  const user = await requireUser();
  const [cohorts, courses] = await Promise.all([getCohorts(), getAllCourses()]);
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish ? {
    title: 'Cohorts', name: 'Cohort name', description: 'Description', create: 'Create', members: 'members', courses: 'courses',
    memberEmail: 'member@gela.edu.vn', addMember: 'Add member', mapCourse: 'Map course', map: 'Map', sync: 'Sync enrollment',
  } : {
    title: 'Nhóm học', name: 'Tên nhóm', description: 'Mô tả', create: 'Tạo', members: 'thành viên', courses: 'khóa học',
    memberEmail: 'thanhvien@gela.edu.vn', addMember: 'Thêm thành viên', mapCourse: 'Gán khóa học', map: 'Gán', sync: 'Đồng bộ ghi danh',
  };
  return <div className='space-y-6'><h1 className='text-3xl font-black'>{copy.title}</h1><form action={createCohortAction} className='flex gap-2 rounded-2xl bg-white p-4 shadow'><input name='name' required placeholder={copy.name} className='rounded-xl border px-3 py-2' /><input name='description' placeholder={copy.description} className='rounded-xl border px-3 py-2' /><button className='rounded-xl bg-gela-green px-4 py-2 font-black text-white'>{copy.create}</button></form>{cohorts.map((cohort) => <section key={cohort.id} className='space-y-3 rounded-2xl bg-white p-5 shadow'><div><p className='font-black'>{cohort.name}</p><p className='text-sm text-slate-500'>{cohort.memberCount} {copy.members} · {cohort.mappingCount} {copy.courses}</p></div><div className='grid gap-2 md:grid-cols-3'><form action={setCohortMemberAction} className='flex gap-2'><input type='hidden' name='cohortId' value={cohort.id} /><input type='hidden' name='status' value='active' /><input name='email' type='email' required placeholder={copy.memberEmail} className='min-w-0 rounded-xl border px-3 py-2' /><button className='rounded-xl border px-3 py-2 font-black'>{copy.addMember}</button></form><form action={setCohortCourseAction} className='flex gap-2'><input type='hidden' name='cohortId' value={cohort.id} /><select name='courseId' required className='min-w-0 rounded-xl border px-3 py-2'><option value=''>{copy.mapCourse}</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><button className='rounded-xl border px-3 py-2 font-black'>{copy.map}</button></form><form action={syncCohortAction}><input type='hidden' name='cohortId' value={cohort.id} /><button className='rounded-xl bg-slate-900 px-3 py-2 font-black text-white'>{copy.sync}</button></form></div></section>)}</div>;
}
