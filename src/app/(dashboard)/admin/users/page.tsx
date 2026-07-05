import { Plus, Shield, Trash2 } from "lucide-react";
import type { Metadata } from "next";

import { requireRole } from "@/server/auth/session";
import { getUsers } from "@/features/users/queries";
import { createUserAction, deleteUserAction } from "@/features/users/actions";

export const metadata: Metadata = {
  title: "Quan ly nguoi dung | GELA online",
};

const roleColors: Record<string, string> = {
  admin: "bg-red-100 text-red-700",
  manager: "bg-purple-100 text-purple-700",
  teacher: "bg-blue-100 text-blue-700",
  student: "bg-emerald-100 text-emerald-700",
  parent: "bg-amber-100 text-amber-700",
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700",
  suspended: "bg-red-100 text-red-700",
  pending: "bg-amber-100 text-amber-700",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  await requireRole("admin");
  const allUsers = await getUsers();
  const { error, created } = await searchParams;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.24em] text-[#72bf44]">Admin</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Quan ly nguoi dung</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-black text-slate-600">
            {allUsers.length} users
          </span>
        </div>
      </div>

      {created ? (
        <p className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          Nguoi dung da duoc tao thanh cong.
        </p>
      ) : null}

      {error === "exists" ? (
        <p className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          Email da ton tai trong he thong.
        </p>
      ) : null}

      {error === "validation" ? (
        <p className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          Vui long dien day du thong tin. Mat khau it nhat 6 ky tu.
        </p>
      ) : null}

      {/* Create user form */}
      <details className="rounded-[2rem] border border-white/70 bg-white/80 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
        <summary className="cursor-pointer p-6 text-lg font-black text-slate-900 select-none">
          <Plus className="mr-2 inline h-5 w-5 text-[#72bf44]" />
          Them nguoi dung moi
        </summary>
        <form action={createUserAction} className="space-y-4 border-t border-slate-100 p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-bold text-slate-700">Ho va ten</label>
              <input id="name" name="name" type="text" required className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15" />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-bold text-slate-700">Email</label>
              <input id="email" name="email" type="email" required className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15" />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-bold text-slate-700">Mat khau</label>
              <input id="password" name="password" type="password" required minLength={6} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15" />
            </div>
            <div>
              <label htmlFor="roleId" className="mb-1 block text-sm font-bold text-slate-700">Vai tro</label>
              <select id="roleId" name="roleId" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-[#72bf44] focus:ring-2 focus:ring-[#72bf44]/15">
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="manager">Manager</option>
                <option value="parent">Parent</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <button type="submit" className="flex h-11 items-center gap-2 rounded-xl bg-[#72bf44] px-5 text-sm font-black text-white shadow-lg shadow-[#72bf44]/20 transition hover:-translate-y-0.5">
            <Plus className="h-4 w-4" />
            Tao nguoi dung
          </button>
        </form>
      </details>

      {/* User table */}
      <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-6 py-4 font-black text-slate-500">Ten</th>
                <th className="px-6 py-4 font-black text-slate-500">Email</th>
                <th className="px-6 py-4 font-black text-slate-500">Vai tro</th>
                <th className="px-6 py-4 font-black text-slate-500">Trang thai</th>
                <th className="px-6 py-4 font-black text-slate-500">Hanh dong</th>
              </tr>
            </thead>
            <tbody>
              {allUsers.map((u) => (
                <tr key={u.id} className="border-b border-slate-50 transition hover:bg-slate-50/50">
                  <td className="px-6 py-4 font-bold text-slate-800">{u.name ?? "—"}</td>
                  <td className="px-6 py-4 font-semibold text-slate-600">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black ${roleColors[u.roleId ?? ""] ?? "bg-slate-100 text-slate-600"}`}>
                      <Shield className="h-3 w-3" />
                      {u.roleId ?? "none"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-black ${statusColors[u.status] ?? "bg-slate-100 text-slate-600"}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <form action={deleteUserAction} className="inline">
                      <input type="hidden" name="userId" value={u.id} />
                      <button type="submit" className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-500" title="Xoa">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
