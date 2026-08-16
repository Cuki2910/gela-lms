'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';

import { deleteArchivedCourseAction } from './actions';

function DeleteButton({ disabled, label, pendingLabel }: { disabled: boolean; label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type='submit'
      disabled={disabled || pending}
      className='rounded-xl bg-red-700 px-3 py-2 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40'
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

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
      <DeleteButton
        disabled={confirmationTitle !== title}
        label={isEnglish ? 'Delete permanently' : 'Xóa vĩnh viễn'}
        pendingLabel={isEnglish ? 'Deleting...' : 'Đang xóa...'}
      />
    </form>
  );
}
