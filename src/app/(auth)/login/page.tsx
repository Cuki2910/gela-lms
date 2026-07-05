import {
  CheckCircle2,
  GraduationCap,
  Headphones,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserRound,
  Video,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { loginAction } from "@/features/auth/actions";

export const metadata: Metadata = {
  title: "Dang nhap | GELA online",
  description: "Dang nhap GELA LMS de tiep tuc hoc tap, lam quiz va theo doi tien do.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string }>;
}) {
  const { error, reset } = await searchParams;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8fff2] text-[#1d2125]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(255,209,1,0.26),transparent_26%),radial-gradient(circle_at_78%_14%,rgba(114,191,68,0.22),transparent_28%),linear-gradient(135deg,#fffdf2_0%,#eefbdd_48%,#dcf6f0_100%)]" />
      <div className="absolute left-[-120px] top-24 h-80 w-80 rounded-full bg-[#72bf44]/20 blur-3xl" />
      <div className="absolute bottom-[-160px] right-[-120px] h-96 w-96 rounded-full bg-[#ffd101]/30 blur-3xl" />
      <div className="absolute left-1/2 top-8 h-24 w-24 rounded-[2rem] border border-white/60 bg-white/35 rotate-12 backdrop-blur" />
      <div className="absolute right-[18%] top-[18%] h-10 w-10 rounded-full bg-[#ffd101] shadow-[0_0_40px_rgba(255,209,1,0.55)]" />

      <section className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl items-center gap-10 px-6 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
        <div className="relative hidden min-h-[680px] lg:block">
          <div className="absolute left-0 top-0 inline-flex items-center gap-3 rounded-full border border-white/70 bg-white/60 px-5 py-3 shadow-lg shadow-emerald-900/5 backdrop-blur-xl">
            <Image src="/images/gela-logo.png" alt="GELA Education" width={92} height={44} className="h-auto w-20" priority />
            <div>
              <p className="text-sm font-black uppercase tracking-[0.28em] text-[#72bf44]">GELA online</p>
              <p className="text-xs font-semibold text-slate-500">Your Bridge to International Success</p>
            </div>
          </div>

          <div className="absolute left-4 top-28 max-w-[600px]">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#1d2125] px-4 py-2 text-sm font-bold text-white shadow-xl shadow-slate-900/15">
              <Sparkles className="h-4 w-4 text-[#ffd101]" />
              LMS moi cho hoc sinh GELA
            </p>
            <h1 className="text-6xl font-black leading-[0.98] tracking-[-0.06em] text-[#172018]">
              Hoc vui hon.
              <span className="block bg-gradient-to-r from-[#72bf44] via-[#59aa33] to-[#ffd101] bg-clip-text text-transparent">
                Tien bo ro hon.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg font-medium leading-8 text-slate-600">
              Theo doi bai hoc, lam quiz, nhan thong bao va xem ket qua trong mot khong gian hoc tap than thien, hien dai.
            </p>
          </div>

          <div className="absolute bottom-8 left-0 h-[340px] w-[620px] rounded-[3rem] border border-white/70 bg-white/55 p-6 shadow-2xl shadow-emerald-950/10 backdrop-blur-2xl">
            <div className="absolute inset-0 rounded-[3rem] bg-[linear-gradient(135deg,rgba(114,191,68,0.14),transparent_45%,rgba(255,209,1,0.18))]" />
            <div className="relative grid h-full grid-cols-[1fr_0.85fr] gap-5">
              <div className="rounded-[2rem] bg-[#72bf44] p-6 text-white shadow-xl shadow-[#72bf44]/25">
                <div className="mb-9 flex items-center justify-between">
                  <div className="rounded-2xl bg-white/20 p-3 backdrop-blur">
                    <Video className="h-7 w-7" />
                  </div>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">Live LMS</span>
                </div>
                <p className="text-sm font-semibold text-white/75">Khong gian hoc truc tuyen</p>
                <h2 className="mt-2 text-3xl font-black tracking-tight">Bai hoc · Quiz · Trao doi</h2>
                <p className="mt-6 text-sm font-semibold leading-6 text-white/80">
                  Dang nhap de xem du lieu hoc tap that cua rieng ban.
                </p>
              </div>

              <div className="space-y-4">
                <div className="rounded-[1.6rem] bg-white p-4 shadow-lg shadow-slate-900/5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-[#fff7c2] p-3 text-[#9a7600]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-400">Bao mat</p>
                      <p className="text-lg font-black text-slate-900">Du lieu sau dang nhap</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-[1.6rem] bg-white p-4 shadow-lg shadow-slate-900/5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-emerald-50 p-3 text-[#72bf44]">
                      <MessageCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-400">Ket noi</p>
                      <p className="text-lg font-black text-slate-900">Hoc sinh · Giao vien</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-[1.6rem] bg-[#1d2125] p-4 text-white shadow-lg shadow-slate-900/10">
                  <p className="text-sm font-bold text-white/55">Sau khi dang nhap</p>
                  <p className="mt-1 font-black">Mo dashboard ca nhan</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[480px]">
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <Image src="/images/gela-logo.png" alt="GELA Education" width={140} height={68} priority />
          </div>

          <div className="rounded-[2.5rem] border border-white/70 bg-white/72 p-6 shadow-2xl shadow-emerald-950/12 backdrop-blur-2xl sm:p-8">
            <div className="mb-8 flex items-start justify-between gap-4">
              <div>
                <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#72bf44]/10 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-[#5ea338]">
                  <GraduationCap className="h-4 w-4" />
                  Student portal
                </p>
                <h2 className="text-4xl font-black tracking-[-0.05em] text-[#172018]">Chao mung tro lai</h2>
                <p className="mt-3 text-sm font-medium leading-6 text-slate-500">
                  Dang nhap de tiep tuc hanh trinh hoc tap cua ban.
                </p>
              </div>
              <div className="hidden rounded-3xl bg-white p-3 shadow-lg shadow-slate-900/5 sm:block">
                <Image src="/images/gela-logo.png" alt="GELA" width={84} height={40} className="h-auto w-20" />
              </div>
            </div>

            {reset ? (
              <p className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                Mat khau da duoc doi thanh cong. Hay dang nhap lai.
              </p>
            ) : null}

            {error ? (
              <p className="mb-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                Sai tai khoan hoac mat khau.
              </p>
            ) : null}

            <form action={loginAction} className="space-y-4">
              <div>
                <label htmlFor="username" className="mb-2 block text-sm font-bold text-slate-700">
                  Ten dang nhap
                </label>
                <div className="group flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
                  <UserRound className="h-5 w-5 text-slate-400 transition group-focus-within:text-[#72bf44]" />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    placeholder="admin"
                    autoComplete="username"
                    required
                    className="h-full flex-1 bg-transparent text-base font-semibold text-slate-800 outline-none placeholder:text-slate-300"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-700">
                  Mat khau
                </label>
                <div className="group flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
                  <LockKeyhole className="h-5 w-5 text-slate-400 transition group-focus-within:text-[#72bf44]" />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="h-full flex-1 bg-transparent text-base font-semibold text-slate-800 outline-none placeholder:text-slate-300"
                  />
                </div>
              </div>

              <button
                id="login-submit"
                type="submit"
                className="group mt-2 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#72bf44] to-[#5ea338] text-base font-black text-white shadow-xl shadow-[#72bf44]/25 transition hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-[#72bf44]/35 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#72bf44]/25"
              >
                Dang nhap
                <CheckCircle2 className="h-5 w-5 transition group-hover:scale-110" />
              </button>
            </form>

            <div className="mt-6 rounded-3xl bg-[#f6f9f1] p-4 text-sm text-slate-600">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white p-3 text-[#72bf44] shadow-sm">
                  <Headphones className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-black text-slate-800">Can ho tro dang nhap?</p>
                  <p className="font-semibold">028 3836 1663 · info@gela.edu.vn</p>
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-sm font-semibold text-slate-500">
              Quen mat khau?{" "}
              <a href="/forgot-password" className="font-black text-[#5ea338] hover:underline">
                Khoi phuc tai day
              </a>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
