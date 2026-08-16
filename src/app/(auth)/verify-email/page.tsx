import Link from 'next/link';

import { verifyEmailToken } from '@/features/auth/email-verification';

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string; lang?: string }> }) {
  const { token, lang } = await searchParams;
  const verified = token ? await verifyEmailToken(token) : false;
  const isEnglish = lang === 'en';
  const copy = isEnglish ? {
    successTitle: 'Email verified', invalidTitle: 'Verification link invalid', successBody: 'Your GELA account email is now verified.', invalidBody: 'Request a new verification email from your account administrator.', login: 'Go to login', switchLanguage: 'Tiếng Việt', toggleHref: `/verify-email?token=${encodeURIComponent(token ?? '')}`,
  } : {
    successTitle: 'Đã xác minh email', invalidTitle: 'Liên kết xác minh không hợp lệ', successBody: 'Email tài khoản GELA của bạn đã được xác minh.', invalidBody: 'Hãy yêu cầu quản trị viên gửi lại email xác minh.', login: 'Đến trang đăng nhập', switchLanguage: 'English', toggleHref: `/verify-email?token=${encodeURIComponent(token ?? '')}&lang=en`,
  };
  const loginHref = isEnglish ? '/login?lang=en' : '/login';
  return <main lang={isEnglish ? 'en' : 'vi'} className='grid min-h-screen place-items-center bg-slate-50 p-6'><section className='w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl'><h1 className='text-2xl font-black text-slate-900'>{verified ? copy.successTitle : copy.invalidTitle}</h1><p className='mt-3 text-sm font-semibold text-slate-500'>{verified ? copy.successBody : copy.invalidBody}</p><Link href={loginHref} className='mt-6 inline-block rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white'>{copy.login}</Link><Link href={copy.toggleHref} className='mt-4 block text-sm font-black text-gela-green-dark hover:underline'>{copy.switchLanguage}</Link></section></main>;
}
