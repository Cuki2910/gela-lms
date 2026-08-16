import { getHomerooms } from '@/features/homerooms';
import { createTimetableEventAction, deleteTimetableEventAction, updateTimetableEventAction } from '@/features/calendar/actions';
import { getTimetableEvents, getTimetableTeachers } from '@/features/calendar/admin-queries';
import { getAllCourses } from '@/features/courses/queries';
import { applyTimetableImportAction, getTimetableImportBatch, previewTimetableImportAction } from '@/features/calendar/timetable-imports';
import { requireCapability } from '@/server/auth/authorization';
import { requireUser } from '@/server/auth/session';
import { toDateTimeLocal } from '@/lib/date-time';
import { ActionError } from '@/components/shared/action-error';
import { ConfirmSubmitButton } from '@/components/shared/confirm-submit-button';

export default async function TimetablePage({ searchParams }: { searchParams: Promise<{ error?: string; ref?: string; importBatch?: string }> }) {
  await requireCapability('calendar.write');
  const user = await requireUser();
  const timeZone = user.timezone;
  const params = await searchParams;
  const importBatch = params.importBatch ? await getTimetableImportBatch(params.importBatch, user.id) : null;
  const [events, courses, teachers, homerooms] = await Promise.all([getTimetableEvents(), getAllCourses(), getTimetableTeachers(), getHomerooms()]);
  const { error, ref } = params;
  const isEnglish = user.locale.startsWith('en');
  const copy = isEnglish ? {
    eyebrow: 'Calendar', title: 'Timetable', intro: (tz: string) => `Timezone: ${tz}. Conflicts are blocked by course, teacher, homeroom, and room.`,
    csvImport: 'CSV import', csvIntro: 'Dry-run preview with row validation. Reuse an idempotency key to return the same batch.', idempotencyKey: 'Idempotency key (optional)', previewImport: 'Preview import', applyImport: 'Apply import',
    sessionTitle: 'Session title', course: 'Course', teacher: 'Teacher', homeroom: 'Homeroom', room: 'Room / Zoom channel', addEvent: 'Add timetable event',
    colSession: 'Session', colCourse: 'Course', colClass: 'Class', colTeacherRoom: 'Teacher / room', colSchedule: 'Schedule', colAction: 'Action', empty: 'No timetable events.',
    edit: 'Edit', reasonForChange: 'Reason for change', save: 'Save + notify', cancelReason: 'Cancellation reason', cancelAction: 'Cancel + notify', cancelConfirm: 'Cancel this session and notify students?', cancelPending: 'Cancelling...',
  } : {
    eyebrow: 'Lịch học', title: 'Thời khóa biểu', intro: (tz: string) => `Múi giờ: ${tz}. Trùng lịch bị chặn theo khóa học, giáo viên, lớp chủ nhiệm và phòng học.`,
    csvImport: 'Import CSV', csvIntro: 'Xem trước không lưu, kiểm tra từng dòng. Dùng lại idempotency key để trả về cùng 1 batch.', idempotencyKey: 'Idempotency key (tùy chọn)', previewImport: 'Xem trước import', applyImport: 'Áp dụng import',
    sessionTitle: 'Tên buổi học', course: 'Khóa học', teacher: 'Giáo viên', homeroom: 'Lớp chủ nhiệm', room: 'Phòng / kênh Zoom', addEvent: 'Thêm buổi học',
    colSession: 'Buổi học', colCourse: 'Khóa học', colClass: 'Lớp', colTeacherRoom: 'Giáo viên / phòng', colSchedule: 'Lịch', colAction: 'Thao tác', empty: 'Chưa có buổi học nào.',
    edit: 'Sửa', reasonForChange: 'Lý do thay đổi', save: 'Lưu + thông báo', cancelReason: 'Lý do hủy', cancelAction: 'Hủy + thông báo', cancelConfirm: 'Hủy buổi học này và thông báo cho học sinh?', cancelPending: 'Đang hủy...',
  };

  return (
    <div className='space-y-6'>
      <div>
        <p className='text-sm font-black uppercase tracking-[0.24em] text-gela-green'>{copy.eyebrow}</p>
        <h1 className='mt-1 text-3xl font-black'>{copy.title}</h1>
        <p className='mt-2 text-sm text-slate-500'>{copy.intro(timeZone)}</p>
      </div>
      <ActionError code={error} locale={user.locale} reference={ref} />
      <section className='rounded-2xl bg-white p-5 shadow'><p className='font-black'>{copy.csvImport}</p><p className='mt-1 text-sm text-slate-500'>{copy.csvIntro}</p><form action={previewTimetableImportAction} className='mt-3 flex flex-wrap gap-2'><input name='file' type='file' accept='.csv,text/csv' required className='text-sm' /><input name='idempotencyKey' placeholder={copy.idempotencyKey} className='rounded-xl border px-3 py-2 text-sm' /><button className='rounded-xl border px-4 py-2 text-sm font-black'>{copy.previewImport}</button></form>{importBatch ? <div className='mt-4 rounded-xl bg-slate-50 p-4'><pre className='overflow-x-auto text-xs'>{JSON.stringify({ report: JSON.parse(importBatch.reportJson), issues: JSON.parse(importBatch.issuesJson) }, null, 2)}</pre>{importBatch.status === 'preview' && JSON.parse(importBatch.issuesJson).length === 0 ? <form action={applyTimetableImportAction} className='mt-3'><input type='hidden' name='batchId' value={importBatch.id} /><button className='rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white'>{copy.applyImport}</button></form> : null}</div> : null}</section>
      <form action={createTimetableEventAction} className='grid gap-3 rounded-2xl bg-white p-5 shadow md:grid-cols-2 xl:grid-cols-4'>
        <input name='title' required maxLength={160} placeholder={copy.sessionTitle} className='rounded-xl border px-3 py-2' />
        <select name='courseId' required className='rounded-xl border px-3 py-2'><option value=''>{copy.course}</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select>
        <select name='teacherId' className='rounded-xl border px-3 py-2'><option value=''>{copy.teacher}</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name || teacher.email}</option>)}</select>
        <select name='homeroomId' className='rounded-xl border px-3 py-2'><option value=''>{copy.homeroom}</option>{homerooms.map((homeroom) => <option key={homeroom.id} value={homeroom.id}>{homeroom.name}</option>)}</select>
        <input name='room' maxLength={120} placeholder={copy.room} className='rounded-xl border px-3 py-2' />
        <input name='eventDate' required type='datetime-local' className='rounded-xl border px-3 py-2' />
        <input name='meetingDurationMinutes' required type='number' min='15' max='480' defaultValue='60' className='rounded-xl border px-3 py-2' />
        <button className='rounded-xl bg-gela-green px-4 py-2 font-black text-white'>{copy.addEvent}</button>
      </form>
      <section className='overflow-x-auto rounded-2xl bg-white p-5 shadow'>
        <table className='w-full min-w-[960px] text-left text-sm'>
          <thead><tr className='text-slate-500'><th className='pb-3'>{copy.colSession}</th><th className='pb-3'>{copy.colCourse}</th><th className='pb-3'>{copy.colClass}</th><th className='pb-3'>{copy.colTeacherRoom}</th><th className='pb-3'>{copy.colSchedule}</th><th className='pb-3'>{copy.colAction}</th></tr></thead>
          <tbody>{events.length === 0 ? <tr><td colSpan={6} className='border-t py-5 text-slate-500'>{copy.empty}</td></tr> : events.map((event) => <tr key={event.id} className='border-t align-top'><td className='py-3 font-bold'>{event.title}</td><td className='py-3'>{event.courseTitle}</td><td className='py-3'>{event.homeroomName ?? '—'}</td><td className='py-3'>{event.teacherName ?? '—'}{event.room ? ` · ${event.room}` : ''}</td><td className='py-3'>{new Intl.DateTimeFormat(user.locale, { timeZone, dateStyle: 'short', timeStyle: 'short' }).format(event.eventDate)} · {event.meetingDurationMinutes ?? 0}m</td><td className='py-3'><details><summary className='cursor-pointer font-black text-gela-green-dark'>{copy.edit}</summary><form action={updateTimetableEventAction} className='mt-3 grid w-[540px] grid-cols-2 gap-2'><input type='hidden' name='eventId' value={event.id} /><input name='title' required defaultValue={event.title} className='rounded-lg border px-2 py-1' /><select name='courseId' required defaultValue={event.courseId ?? ''} className='rounded-lg border px-2 py-1'>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select><select name='teacherId' defaultValue={event.teacherId ?? ''} className='rounded-lg border px-2 py-1'><option value=''>{copy.teacher}</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name || teacher.email}</option>)}</select><select name='homeroomId' defaultValue={event.homeroomId ?? ''} className='rounded-lg border px-2 py-1'><option value=''>{copy.homeroom}</option>{homerooms.map((homeroom) => <option key={homeroom.id} value={homeroom.id}>{homeroom.name}</option>)}</select><input name='room' defaultValue={event.room ?? ''} placeholder={copy.room} className='rounded-lg border px-2 py-1' /><input name='eventDate' required type='datetime-local' defaultValue={toDateTimeLocal(event.eventDate, timeZone)} className='rounded-lg border px-2 py-1' /><input name='meetingDurationMinutes' required type='number' min='15' max='480' defaultValue={event.meetingDurationMinutes ?? 60} className='rounded-lg border px-2 py-1' /><input name='changeReason' maxLength={500} placeholder={copy.reasonForChange} className='col-span-2 rounded-lg border px-2 py-1' /><button className='rounded-lg bg-slate-900 px-3 py-1 text-sm font-black text-white'>{copy.save}</button></form><form action={deleteTimetableEventAction} className='mt-2 flex gap-2'><input type='hidden' name='eventId' value={event.id} /><input name='changeReason' required maxLength={500} placeholder={copy.cancelReason} className='rounded-lg border px-2 py-1 text-sm' /><ConfirmSubmitButton confirmMessage={copy.cancelConfirm} pendingLabel={copy.cancelPending} className='text-sm font-black text-red-700'>{copy.cancelAction}</ConfirmSubmitButton></form></details></td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
