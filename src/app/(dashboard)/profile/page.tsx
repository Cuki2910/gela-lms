import { LockKeyhole, Mail, Phone, Save, User } from "lucide-react";
import type { Metadata } from "next";

import { requireUser } from "@/server/auth/session";
import { updateUserAction } from "@/features/users/actions";

export const metadata: Metadata = {
  title: "Profile | GELA online",
};

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-900">My profile</h1>
        <p className="mt-1 text-sm font-semibold text-slate-500">Update your personal information.</p>
      </div>

      <form action={updateUserAction} className="space-y-6">
        <input type="hidden" name="userId" value={user.id} />

        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <h2 className="mb-5 text-lg font-black text-slate-900">Basic information</h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-bold text-slate-700">Full name</label>
              <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
                <User className="h-5 w-5 text-slate-400" />
                <input id="name" name="name" type="text" defaultValue={user.name ?? ""} required className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none" />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">Email</label>
              <div className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4">
                <Mail className="h-5 w-5 text-slate-400" />
                <span className="text-sm font-semibold text-slate-500">{user.email}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>
            </div>

            <div>
              <label htmlFor="phone" className="mb-2 block text-sm font-bold text-slate-700">Phone number</label>
              <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
                <Phone className="h-5 w-5 text-slate-400" />
                <input id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none" />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
          <h2 className="mb-5 text-lg font-black text-slate-900">Change password</h2>
          <p className="mb-4 text-xs font-semibold text-slate-500">Leave blank if you don&apos;t want to change your password.</p>

          <div>
            <label htmlFor="newPassword" className="mb-2 block text-sm font-bold text-slate-700">New password</label>
            <div className="group flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#72bf44] focus-within:ring-4 focus-within:ring-[#72bf44]/15">
              <LockKeyhole className="h-5 w-5 text-slate-400" />
              <input id="newPassword" name="newPassword" type="password" placeholder="At least 6 characters" minLength={6} className="h-full flex-1 bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:text-slate-300" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
            {user.roleId ?? "student"}
          </span>
          <span className="text-xs font-semibold text-slate-400">·</span>
          <span className="text-xs font-semibold text-slate-400">
            Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US") : "N/A"}
          </span>
        </div>

        <button
          type="submit"
          className="flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#72bf44] to-[#5ea338] px-6 text-sm font-black text-white shadow-xl shadow-[#72bf44]/25 transition hover:-translate-y-0.5"
        >
          <Save className="h-4 w-4" />
          Save changes
        </button>
      </form>
    </div>
  );
}
