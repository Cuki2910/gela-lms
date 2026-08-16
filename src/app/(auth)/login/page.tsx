import { CheckCircle2, Headphones, LockKeyhole, UserRound } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import { PendingSubmitButton } from '@/components/shared/pending-submit-button';
import { loginAction } from '@/features/auth/actions';

export const metadata: Metadata = { title: 'Đăng nhập | GELA online', description: 'Đăng nhập GELA LMS để tiếp tục học tập.' };

type LoginPageProps = { searchParams: Promise<{ error?: string; reset?: string; lang?: string }> };

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error, reset, lang } = await searchParams;
  const isEnglish = lang === 'en';
  const copy = isEnglish ? {
    heading: 'Sign in', intro: 'Use your GELA account to continue learning.', account: 'Username or email', password: 'Password', otp: 'MFA code or recovery code', signIn: 'Sign in', reset: 'Password changed. Please sign in again.', error: 'Incorrect username or password.', support: 'Need sign-in help?', forgot: 'Forgot your password?', resetLink: 'Reset it here', noAccount: 'No account yet?', register: 'Student registration', language: 'Tiếng Việt', passwordPlaceholder: 'Password', forgotHref: '/forgot-password?lang=en', registerHref: '/register?lang=en', toggleHref: '/login',
  } : {
    heading: 'Đăng nhập', intro: 'Dùng tài khoản GELA để tiếp tục học tập.', account: 'Tài khoản hoặc email', password: 'Mật khẩu', otp: 'Mã MFA hoặc recovery code', signIn: 'Đăng nhập', reset: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.', error: 'Sai tài khoản hoặc mật khẩu.', support: 'Cần hỗ trợ đăng nhập?', forgot: 'Quên mật khẩu?', resetLink: 'Đặt lại tại đây', noAccount: 'Chưa có tài khoản?', register: 'Đăng ký học sinh', language: 'English', passwordPlaceholder: 'Mật khẩu', forgotHref: '/forgot-password', registerHref: '/register', toggleHref: '/login?lang=en',
  };

  return <main lang={isEnglish ? 'en' : 'vi'} className='flex min-h-screen items-center justify-center bg-[#f6faf1] px-5 py-8 text-slate-950'>
    <section className='w-full max-w-[420px]'>
      <div className='mb-8 text-center'><Image src='/images/gela-logo.png' alt='GELA Education' width={132} height={64} priority className='mx-auto h-auto w-32' /><p className='mt-4 text-sm font-black uppercase tracking-[0.24em] text-gela-green'>GELA online</p><p className='mt-1 text-sm font-semibold text-slate-500'>Your Bridge to International Success</p><Link href={copy.toggleHref} className='mt-3 inline-block text-sm font-black text-gela-green-dark hover:underline'>{copy.language}</Link></div>
      <div className='rounded-lg border border-[#dfe8d7] bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8'>
        <div className='mb-7'><h1 className='text-3xl font-black text-slate-950'>{copy.heading}</h1><p className='mt-2 text-sm font-semibold leading-6 text-slate-600'>{copy.intro}</p></div>
        {reset ? <p className='mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700'>{copy.reset}</p> : null}
        {error ? <p className='mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600'>{copy.error}</p> : null}
        <form action={loginAction} className='space-y-5'><input type='hidden' name='locale' value={isEnglish ? 'en-US' : 'vi-VN'} />
          <div><label htmlFor='username' className='mb-2 block text-sm font-black text-slate-700'>{copy.account}</label><div className='flex h-14 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15'><UserRound className='h-5 w-5 text-slate-400' /><input id='username' name='username' type='text' placeholder='demo.khang@gela.edu.vn' autoComplete='username' required className='h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400' /></div></div>
          <div><label htmlFor='password' className='mb-2 block text-sm font-black text-slate-700'>{copy.password}</label><div className='flex h-14 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15'><LockKeyhole className='h-5 w-5 text-slate-400' /><input id='password' name='password' type='password' placeholder={copy.passwordPlaceholder} autoComplete='current-password' required className='h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400' /></div></div>
          <div><label htmlFor='otp' className='mb-2 block text-sm font-black text-slate-700'>{copy.otp}</label><input id='otp' name='otp' autoComplete='one-time-code' pattern='[A-Za-z0-9]{6,12}' maxLength={12} className='h-14 w-full rounded-lg border border-slate-200 px-4 text-base font-semibold outline-none focus:border-gela-green' /></div>
          <PendingSubmitButton id='login-submit' pendingLabel={isEnglish ? 'Signing in...' : 'Dang dang nhap...'} className='flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-gela-green text-base font-black text-white shadow-lg shadow-gela-green/20 transition hover:bg-gela-green-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gela-green/25'>{copy.signIn}<CheckCircle2 className='h-5 w-5' /></PendingSubmitButton>
        </form>
        <div className='mt-6 border-t border-slate-100 pt-6'><div className='flex items-start gap-3'><div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fff7c2] text-[#9a7600]'><Headphones className='h-5 w-5' /></div><div><p className='font-black text-slate-900'>{copy.support}</p><p className='mt-1 text-sm font-semibold leading-6 text-slate-500'>028 3836 1663 · info@gela.edu.vn</p></div></div></div>
        <p className='mt-6 text-center text-sm font-semibold text-slate-500'>{copy.forgot} <Link href={copy.forgotHref} className='font-black text-gela-green-dark hover:underline'>{copy.resetLink}</Link></p>
        <p className='mt-3 text-center text-sm font-semibold text-slate-500'>{copy.noAccount} <Link href={copy.registerHref} className='font-black text-gela-green-dark hover:underline'>{copy.register}</Link></p>
      </div>
    </section>
  </main>;
}
