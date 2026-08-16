import { LockKeyhole, Mail, Phone, Save, User } from "lucide-react";
import type { Metadata } from "next";

import { requireUser } from "@/server/auth/session";
import { updateUserAction } from "@/features/users/actions";
import { acknowledgeRecoveryCodesAction, enableMfaAction, regenerateRecoveryCodesAction, startMfaSetupAction } from '@/features/auth/actions';
import { getMfaSetup } from '@/features/auth/mfa';
import { formatDate } from '@/lib/date-time';

export const metadata: Metadata = {
  title: "Profile | GELA online",
};

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ mfa?: string; force?: string }> }) {
  const user = await requireUser();
  const isEnglish = user.locale === 'en-US';
  const copy = isEnglish ? {
    title: 'My profile', intro: 'Update your personal information.', force: 'You must change your password before continuing.', basic: 'Basic information', name: 'Full name', email: 'Email', emailLocked: 'Email cannot be changed.', phone: 'Phone number', language: 'Language', timezone: 'Timezone', password: 'Change password', passwordHint: 'Leave blank if you do not want to change your password.', newPassword: 'New password', newPasswordHint: 'At least 6 characters', joined: 'Joined', unavailable: 'N/A', save: 'Save changes', mfaTitle: 'Two-factor authentication', mfaRequired: 'MFA is required for this account.', mfaEnabled: 'TOTP is enabled.', mfaSetup: 'Add this secret to your authenticator app, then confirm the code:', otp: '6-digit code', enable: 'Enable MFA', invalid: 'Invalid code.', setup: 'Set up MFA', recovery: 'Store these recovery codes securely. They are shown only once.', saved: 'I saved the codes', regenerate: 'Regenerate recovery codes',
  } : {
    title: 'Hồ sơ của tôi', intro: 'Cập nhật thông tin cá nhân.', force: 'Bạn phải đổi mật khẩu trước khi tiếp tục.', basic: 'Thông tin cơ bản', name: 'Họ và tên', email: 'Email', emailLocked: 'Không thể thay đổi email.', phone: 'Số điện thoại', language: 'Ngôn ngữ', timezone: 'Múi giờ', password: 'Đổi mật khẩu', passwordHint: 'Để trống nếu bạn không muốn đổi mật khẩu.', newPassword: 'Mật khẩu mới', newPasswordHint: 'Ít nhất 6 ký tự', joined: 'Tham gia', unavailable: 'Không có', save: 'Lưu thay đổi', mfaTitle: 'Xác thực hai bước', mfaRequired: 'MFA bắt buộc cho tài khoản này.', mfaEnabled: 'Đã bật TOTP.', mfaSetup: 'Nhập secret vào ứng dụng authenticator, rồi xác nhận mã:', otp: 'Mã 6 số', enable: 'Bật MFA', invalid: 'Mã không hợp lệ.', setup: 'Thiết lập MFA', recovery: 'Lưu các recovery code này ở nơi an toàn. Chúng chỉ hiện một lần.', saved: 'Đã lưu codes', regenerate: 'Tạo lại recovery codes',
  };
  const [mfa, params] = await Promise.all([getMfaSetup(user.id), searchParams]);
  const currentPasswordLabel = isEnglish ? 'Current password' : 'M\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i';

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-900">{copy.title}</h1>
        <p className="mt-1 text-sm font-semibold text-slate-500">{copy.intro}</p>
        {params.force ? <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">{copy.force}</p> : null}
      </div>

      <form action={updateUserAction} className="space-y-6">
        <input type="hidden" name="userId" value={user.id} />

        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <h2 className="mb-5 text-lg font-black text-slate-900">{copy.basic}</h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-bold text-slate-700">{copy.name}</label>
              <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15">
                <User className="h-5 w-5 text-slate-400" />
                <input id="name" name="name" type="text" defaultValue={user.name ?? ""} required className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none" />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">{copy.email}</label>
              <div className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4">
                <Mail className="h-5 w-5 text-slate-400" />
                <span className="text-sm font-semibold text-slate-500">{user.email}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{copy.emailLocked}</p>
            </div>

            <div>
              <label htmlFor="phone" className="mb-2 block text-sm font-bold text-slate-700">{copy.phone}</label>
              <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15">
                <Phone className="h-5 w-5 text-slate-400" />
                <input id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-bold text-slate-700">{copy.language}<select name="locale" defaultValue={user.locale} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold"><option value="vi-VN">Tiếng Việt</option><option value="en-US">English</option></select></label><label className="block text-sm font-bold text-slate-700">{copy.timezone}<select name="timezone" defaultValue={user.timezone} className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold"><option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (UTC+7)</option><option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option><option value="UTC">UTC</option></select></label></div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <h2 className="mb-5 text-lg font-black text-slate-900">{copy.password}</h2>
          <p className="mb-4 text-xs font-semibold text-slate-500">{copy.passwordHint}</p>

          <div>
            <label htmlFor="currentPassword" className="mb-2 block text-sm font-bold text-slate-700">{currentPasswordLabel}</label>
            <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15">
              <LockKeyhole className="h-5 w-5 text-slate-400" />
              <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:text-slate-300" />
            </div>
          </div>

          <div>
            <label htmlFor="newPassword" className="mb-2 block text-sm font-bold text-slate-700">{copy.newPassword}</label>
            <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-gela-green focus-within:ring-4 focus-within:ring-gela-green/15">
              <LockKeyhole className="h-5 w-5 text-slate-400" />
              <input id="newPassword" name="newPassword" type="password" placeholder={copy.newPasswordHint} minLength={6} className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:text-slate-300" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
            {user.roleId ?? "student"}
          </span>
          <span className="text-xs font-semibold text-slate-400">·</span>
          <span className="text-xs font-semibold text-slate-400">
            {copy.joined} {user.createdAt ? formatDate(new Date(user.createdAt), user.locale, user.timezone) : copy.unavailable}
          </span>
        </div>

        <button
          type="submit"
          className="flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-gela-green to-gela-green-dark px-6 text-sm font-black text-white shadow-xl shadow-gela-green/25 transition hover:-translate-y-0.5"
        >
          <Save className="h-4 w-4" />
          {copy.save}
        </button>
      </form>

      <section className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5">
        <h2 className="text-lg font-black text-slate-900">{copy.mfaTitle}</h2>
        {mfa.required ? <p className='mt-2 text-sm font-bold text-amber-700'>{copy.mfaRequired}</p> : null}
        {mfa.enabled ? <p className='mt-2 text-sm font-bold text-emerald-700'>{copy.mfaEnabled}</p> : mfa.secret ? (
          <form action={enableMfaAction} className="mt-4 space-y-3">
            <p className="text-sm font-semibold text-slate-600">{copy.mfaSetup} <code className="break-all font-black">{mfa.secret}</code></p>
            <input name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required placeholder={copy.otp} className="h-11 rounded-xl border border-slate-200 px-3" />
            <button className="rounded-xl bg-gela-green px-4 py-2 text-sm font-black text-white">{copy.enable}</button>
            {params.mfa === 'invalid' ? <p className="text-sm font-bold text-red-600">{copy.invalid}</p> : null}
          </form>
        ) : <form action={startMfaSetupAction} className="mt-4"><button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white">Thiết lập MFA</button></form>}
        {mfa.recoveryCodes ? <div className='mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4'><p className='text-sm font-bold text-amber-900'>Lưu các recovery code này ở nơi an toàn. Chúng chỉ hiện một lần.</p><div className='grid grid-cols-2 gap-2 font-mono text-sm font-black text-slate-800'>{mfa.recoveryCodes.map((code) => <code key={code}>{code}</code>)}</div><form action={acknowledgeRecoveryCodesAction}><button className='rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white'>Đã lưu codes</button></form></div> : mfa.enabled ? <form action={regenerateRecoveryCodesAction} className='mt-4'><button className='rounded-xl border border-slate-300 px-4 py-2 text-sm font-black text-slate-700'>Tạo lại recovery codes</button></form> : null}
      </section>
    </div>
  );
}
