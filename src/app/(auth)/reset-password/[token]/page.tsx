import {
  GraduationCap,
  Headphones,
  LockKeyhole,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { resetPasswordAction } from "@/features/auth/actions";

export const metadata: Metadata = {
  title: "Doi mat khau | GELA online",
  description: "Dat lai mat khau tai khoan GELA LMS.",
};

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;

  const errorMessages: Record<string, string> = {
    invalid: "Mat khau phai it nhat 6 ky tu.",
    mismatch: "Mat khau xac nhan khong khop.",
    expired: "Lien ket da het han hoac da duoc su dung.",
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8fff2] text-[#1d2125]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(255,209,1,0.26),transparent_26%),radial-gradient(circle_at_78%_14%,rgba(114,191,68,0.22),transparent_28%),linear-gradient(135deg,#fffdf2_0%,#eefbdd_48%,#dcf6f0_100%)]" />
      <div className="absolute left-[-120px] top-24 h-80 w-80 rounded-full bg-[#72bf44]/20 blur-3xl" />
      <div className="absolute bottom-[-160px] right-[-120px] h-96 w-96 rounded-full bg-[#ffd101]/30 blur-3xl" />

      <section className="relative z-10 flex min-h-screen items-center justify-center px-6 py-8">
        <div className="w-full max-w-[480px]">
          <div className="mb-8 flex items-center justify-center">
            <Image src="/images/gela-logo.png" alt="GELA Education" width={140} height={68} priority />
          </div>

          <div className="rounded-[2.5rem] border border-white/70 bg-white/72 p-6 shadow-2xl shadow-emerald-950/12 backdrop-blur-2xl sm:p-8">
            <div className="mb-8">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#72bf44]/10 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-[#5ea338]">
                <GraduationCap className="h-4 w-4" />
                Reset password
              </p>
              <h2 className="text-3xl font-black tracking-[-0.05em] text-[#172018]">Dat mat khau moi</h2>
              <p className="mt-3 text-sm font-medium leading-6 text-slate-500">
                Nhap mat khau moi cho tai khoan cua ban.
              </p>
            </div>

            {error ? (
              <p className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {errorMessages[error] ?? "Co loi xay ra."}
              </p>
            ) : null}

            <form action={resetPasswordAction} className="space-y-4">
              <input type="hidden" name="token" value={token} />

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-700">
                  Mat khau moi
                </label>
                <div className="group flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
                  <LockKeyhole className="h-5 w-5 text-slate-400 transition group-focus-within:text-[#72bf44]" />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="It nhat 6 ky tu"
                    required
                    minLength={6}
                    className="h-full flex-1 bg-transparent text-base font-semibold text-slate-800 outline-none placeholder:text-slate-300"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="confirm" className="mb-2 block text-sm font-bold text-slate-700">
                  Xac nhan mat khau
                </label>
                <div className="group flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
                  <LockKeyhole className="h-5 w-5 text-slate-400 transition group-focus-within:text-[#72bf44]" />
                  <input
                    id="confirm"
                    name="confirm"
                    type="password"
                    placeholder="Nhap lai mat khau"
                    required
                    minLength={6}
                    className="h-full flex-1 bg-transparent text-base font-semibold text-slate-800 outline-none placeholder:text-slate-300"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="group flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#72bf44] to-[#5ea338] text-base font-black text-white shadow-xl shadow-[#72bf44]/25 transition hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-[#72bf44]/35"
              >
                Doi mat khau
                <LockKeyhole className="h-5 w-5 transition group-hover:scale-110" />
              </button>
            </form>

            <div className="mt-6 rounded-3xl bg-[#f6f9f1] p-4 text-sm text-slate-600">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white p-3 text-[#72bf44] shadow-sm">
                  <Headphones className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-black text-slate-800">Can ho tro?</p>
                  <p className="font-semibold">028 3836 1663 · info@gela.edu.vn</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
