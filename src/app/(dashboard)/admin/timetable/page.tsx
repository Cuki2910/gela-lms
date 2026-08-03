import { getHomerooms } from '@/features/homerooms';
import { createTimetableEventAction, deleteTimetableEventAction, updateTimetableEventAction } from '@/features/calendar/actions';
import { getTimetableEvents, getTimetableTeachers } from '@/features/calendar/admin-queries';
import { getAllCourses } from '@/features/courses/queries';
import { applyTimetableImportAction, getTimetableImportBatch, previewTimetableImportAction } from '@/features/calendar/timetable-imports';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { toDateTimeLocal } from '@/lib/date-time';
import { ActionError } from '@/components/shared/action-error';

export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string; importBatch?: string }> }) {
  await requireCapability('calendar.write');
  const user = await requireUser();
  const timeZone = user.timezone;
  const params = await searchParams;
  const importBatch = params.importBatch ? await getTimetableImportBatch(params.importBatch, user.id) : null;
  const [events, courses, teachers, homerooms] = await Promise.all([getTimetableEvents(), getAllCourses(), getTimetableTeachers(), getHomerooms()]);
  const { error, ref } = params;

  return (
    <div className='space-y-6'>
      <div>
        <p className='text-sm font-black uppercase tracking-[0.24em] text-[#72bf44]'>Calendar</p>
        <h1 className='mt-1 text-3xl font-black'>Timetable</h1>
        <p className='mt-2 text-sm text-slate-500'>Timezone: {timeZone}. Conflicts are blocked by course, teacher, homeroom, and room.</p>
      </div>
      <ActionError code={error} locale={user.locale} reference={ref} />
      <section className='rounded-2xl bg-white p-5 shadow'><p className='font-black'>CSV import</p><p className='mt-1 text-sm text-slate-500'>Dry-run preview with row validation. Reuse an idempotency key to return the same batch.</p><form action={previewTimetableImportAction} className='mt-3 flex flex-wrap gap-2'><input name='file' type='file' accept='.csv,text/csv' required className='text-sm' /><input name='idempotencyKey' placeholder='Idempotency key (optional)' className='rounded-xl border px-3 py-2 text-sm' /><button className='rounded-xl border px-4 py-2 text-sm font-black'>Preview import</button></form>{importBatch ? <div className='mt-4 rounded-xl bg-slate-50 p-4'><pre className='overflow-x-auto text-xs'>{JSON.stringify({ report: JSON.parse(importBatch.reportJson), issues: JSON.parse(importBatch.issuesJson) }, null, 2)}</pre>{importBatch.status === 'preview' && JSON.parse(importBatch.issuesJson).length === 0 ? <form action={applyTimetableImportAction} className='mt-3'><input type='hidden' name='batchId' value={importBatch.id} /><button className='rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white'>Apply import</button></form> : null}</div> : null}</section>
      <form action={createTimetableEventAction} className='grid gap-3 rounded-2xl bg-white p-5 shadow md:grid-cols-2 xl:grid-cols-4'>
        <input name='title' required maxLength={160} placeholder='Session title' className='rounded-xl border px-3 py-2' />
        <select name='courseId' required className='rounded-xl border px-3 py-2'><option value=''>Course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select>
        <select name='teacherId' className='rounded-xl border px-3 py-2'><option value=''>Teacher</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name || teacher.email}</option>)}</select>
        <select name='homeroomId' className='rounded-xl border px-3 py-2'><option value=''>Homeroom</option>{homerooms.map((homeroom) => <option key={homeroom.id} value={homeroom.id}>{homeroom.name}</option>)}</select>
        <input name='room' maxLength={120} placeholder='Room / Zoom channel' className='rounded-xl border px-3 py-2' />
        <input name='eventDate' required type='datetime-local' className='rounded-xl border px-3 py-2' />
        <input name='meetingDurationMinutes' required type='number' min='15' max='480' defaultValue='60' className='rounded-xl border px-3 py-2' />
        <button className='rounded-xl bg-[#72bf44] px-4 py-2 font-black text-white'>Add timetable event</button>
      </form>
      <section className='overflow-x-auto rounded-2xl bg-white p-5 shadow'>
        <table className='w-full min-w-[960px] text-left text-sm'>
          <thead><tr className='text-slate-500'><th className='pb-3'>Session</th><th className='pb-3'>Course</th><th className='pb-3'>Class</th><th className='pb-3'>Teacher / room</th><th className='pb-3'>Schedule</th><th className='pb-3'>Action</th></tr></thead>
          <tbody>{events.length === 0 ? <tr><td colSpan={6} className='border-t py-5 text-slate-500'>No timetable events.</td></tr> : events.map((event) => <tr key={event.id} className='border-t align-top'><td className='py-3 font-bold'>{event.title}</td><td className='py-3'>{event.courseTitle}</td><td className='py-3'>{event.homeroomName ?? '—'}</td><td className='py-3'>{event.teacherName ?? '—'}{event.room ? ` · ${event.room}` : ''}</td><td className='py-3'>{new Intl.DateTimeFormat(user.locale, { timeZone, dateStyle: 'short', timeStyle: 'short' }).format(event.eventDate)} · {event.meetingDurationMinutes ?? 0}m</td><td className='py-3'><details><summary className='cursor-pointer font-black text-[#5ea338]'>Edit</summary><form action={updateTimetableEventAction} className='mt-3 grid w-[540px] grid-cols-2 gap-2'><input type='hidden' name='eventId' value={event.id} /><input name='title' required defaultValue={event.title} className='rounded-lg border px-2 py-1' /><select name='courseId' required defaultValue={event.courseId ?? ''} className='rounded-lg border px-2 py-1'>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><select name='teacherId' defaultValue={event.teacherId ?? ''} className='rounded-lg border px-2 py-1'><option value=''>Teacher</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name || teacher.email}</option>)}</select><select name='homeroomId' defaultValue={event.homeroomId ?? ''} className='rounded-lg border px-2 py-1'><option value=''>Homeroom</option>{homerooms.map((homeroom) => <option key={homeroom.id} value={homeroom.id}>{homeroom.name}</option>)}</select><input name='room' defaultValue={event.room ?? ''} placeholder='Room' className='rounded-lg border px-2 py-1' /><input name='eventDate' required type='datetime-local' defaultValue={toDateTimeLocal(event.eventDate, timeZone)} className='rounded-lg border px-2 py-1' /><input name='meetingDurationMinutes' required type='number' min='15' max='480' defaultValue={event.meetingDurationMinutes ?? 60} className='rounded-lg border px-2 py-1' /><input name='changeReason' maxLength={500} placeholder='Reason for change' className='col-span-2 rounded-lg border px-2 py-1' /><button className='rounded-lg bg-slate-900 px-3 py-1 text-sm font-black text-white'>Save + notify</button></form><form action={deleteTimetableEventAction} className='mt-2 flex gap-2'><input type='hidden' name='eventId' value={event.id} /><input name='changeReason' required maxLength={500} placeholder='Cancellation reason' className='rounded-lg border px-2 py-1 text-sm' /><button className='text-sm font-black text-red-700'>Cancel + notify</button></form></details></td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
