'use client';

import { useState } from 'react';

import { deleteArchivedCourseAction } from './actions';

export function DeleteArchivedCourseForm({ courseId, title, locale }: { courseId: string; title: string; locale: string }) {
  const [confirmationTitle, setConfirmationTitle] = useState('');
  const isEnglish = locale === 'en-US';

  return (
    <form action={deleteArchivedCourseAction} className='flex flex-wrap items-center gap-2'>
      <input type='hidden' name='courseId' value={courseId} />
      <label className='sr-only' htmlFor={`delete-course-${courseId}`}>
        {isEnglish ? `Type ${title} to confirm permanent deletion` : `Nhập ${title} để xác nhận xóa vĩnh viễn`}
      </label>
      <input
        id={`delete-course-${courseId}`}
        name='confirmationTitle'
        value={confirmationTitle}
        onChange={(event) => setConfirmationTitle(event.target.value)}
        placeholder={title}
        autoComplete='off'
        className='min-w-52 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm'
      />
      <button
        type='submit'
        disabled={confirmationTitle !== title}
        className='rounded-xl bg-red-700 px-3 py-2 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40'
      >
        {isEnglish ? 'Delete permanently' : 'Xóa vĩnh viễn'}
      </button>
    </form>
  );
}
