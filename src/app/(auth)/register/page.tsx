import { CheckCircle2, LockKeyhole, Mail, UserRound } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import { ActionError } from '@/components/shared/action-error';
import { PendingSubmitButton } from '@/components/shared/pending-submit-button';
import { registerAction } from '@/features/auth/actions';

export const metadata: Metadata = {
  title: 'Đăng ký | GELA online',
  description: 'Tạo tài khoản học sinh GELA LMS.',
};

type RegisterPageProps = {
  searchParams: Promise<{ error?: string; ref?: string; lang?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { error, ref, lang } = await searchParams;
  const isEnglish = lang === 'en';
  const copy = isEnglish ? {
    badge: 'Student account',
    title: 'Create your account',
    intro: 'New accounts are student accounts. Parents, teachers, and administrators receive access from GELA.',
    name: 'Full name',
    namePlaceholder: 'Nguyen Van An',
    password: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    confirm: 'Confirm password',
    confirmPlaceholder: 'Enter your password again',
    submit: 'Create account',
    existing: 'Already have an account?',
    login: 'Sign in',
    language: 'Tiếng Việt',
    toggleHref: '/register',
    loginHref: '/login?lang=en',
    errors: {
      validation: 'Enter a full name, valid email, and a password of at least 6 characters.',
      mismatch: 'Password confirmation does not match.',
      exists: 'This email already has an account.',
      default: 'Registration failed. Please try again.',
    },
  } : {
    badge: 'Tài khoản học sinh',
    title: 'Đăng ký',
    intro: 'Tài khoản mới mặc định là học sinh. Phụ huynh, giáo viên và quản trị viên được GELA cấp quyền.',
    name: 'Họ tên',
    namePlaceholder: 'Nguyễn Văn An',
    password: 'Mật khẩu',
    passwordPlaceholder: 'Ít nhất 6 ký tự',
    confirm: 'Nhập lại mật khẩu',
    confirmPlaceholder: 'Nhập lại mật khẩu',
    submit: 'Tạo tài khoản',
    existing: 'Đã có tài khoản?',
    login: 'Đăng nhập',
    language: 'English',
    toggleHref: '/register?lang=en',
    loginHref: '/login',
    errors: {
      validation: 'Vui lòng nhập đủ họ tên, email hợp lệ và mật khẩu ít nhất 6 ký tự.',
      mismatch: 'Mật khẩu xác nhận không khớp.',
      exists: 'Email này đã có tài khoản.',
      default: 'Không thể đăng ký. Vui lòng thử lại.',
    },
  };

  return (
    <main lang={isEnglish ? 'en' : 'vi'} className='flex min-h-screen items-center justify-center bg-[#f6faf1] px-5 py-8 text-slate-950'>
      <section className='w-full max-w-[440px]'>
        <div className='mb-8 text-center'>
          <Image src='/images/gela-logo.png' alt='GELA Education' width={132} height={64} priority className='mx-auto h-auto w-32' />
          <p className='mt-4 text-sm font-black uppercase tracking-[0.24em] text-gela-green'>GELA online</p>
          <p className='mt-1 text-sm font-semibold text-slate-500'>Your Bridge to International Success</p>
          <Link href={copy.toggleHref} className='mt-3 inline-block text-sm font-black text-gela-green-dark hover:underline'>{copy.language}</Link>
        </div>

        <div className='rounded-lg border border-[#dfe8d7] bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8'>
          <div className='mb-7'>
            <p className='mb-2 text-sm font-black uppercase tracking-[0.14em] text-gela-green-dark'>{copy.badge}</p>
            <h1 className='text-3xl font-black text-slate-950'>{copy.title}</h1>
            <p className='mt-2 text-sm font-semibold leading-6 text-slate-600'>{copy.intro}</p>
          </div>

          <ActionError code={error} reference={ref} />
          {error ? <p className='mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600'>{copy.errors[error as keyof typeof copy.errors] ?? copy.errors.default}</p> : null}

          <form action={registerAction} className='space-y-5'>
            <input type='hidden' name='locale' value={isEnglish ? 'en-US' : 'vi-VN'} />
            <div>
              <label htmlFor='name' className='mb-2 block text-sm font-black text-slate-700'>{copy.name}</label>
              <div className='flex h-14 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15'>
                <UserRound className='h-5 w-5 text-slate-400' />
                <input id='name' name='name' type='text' autoComplete='name' required placeholder={copy.namePlaceholder} className='h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400' />
              </div>
            </div>
            <div>
              <label htmlFor='email' className='mb-2 block text-sm font-black text-slate-700'>Email</label>
              <div className='flex h-14 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15'>
                <Mail className='h-5 w-5 text-slate-400' />
                <input id='email' name='email' type='email' autoComplete='email' required placeholder='student@example.com' className='h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400' />
              </div>
            </div>
            <div>
              <label htmlFor='password' className='mb-2 block text-sm font-black text-slate-700'>{copy.password}</label>
              <div className='flex h-14 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15'>
                <LockKeyhole className='h-5 w-5 text-slate-400' />
                <input id='password' name='password' type='password' minLength={6} autoComplete='new-password' required placeholder={copy.passwordPlaceholder} className='h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400' />
              </div>
            </div>
            <div>
              <label htmlFor='confirm' className='mb-2 block text-sm font-black text-slate-700'>{copy.confirm}</label>
              <div className='flex h-14 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15'>
                <LockKeyhole className='h-5 w-5 text-slate-400' />
                <input id='confirm' name='confirm' type='password' minLength={6} autoComplete='new-password' required placeholder={copy.confirmPlaceholder} className='h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400' />
              </div>
            </div>
            <PendingSubmitButton pendingLabel={isEnglish ? 'Creating account...' : 'Dang tao tai khoan...'} className='flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-gela-green text-base font-black text-white shadow-lg shadow-gela-green/20 transition hover:bg-gela-green-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25'>
              {copy.submit}<CheckCircle2 className='h-5 w-5' />
            </PendingSubmitButton>
          </form>

          <p className='mt-6 text-center text-sm font-semibold text-slate-500'>{copy.existing} <Link href={copy.loginHref} className='font-black text-gela-green-dark hover:underline'>{copy.login}</Link></p>
        </div>
      </section>
    </main>
  );
}
