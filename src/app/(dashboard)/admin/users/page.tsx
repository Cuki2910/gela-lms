import { Plus, Shield, Trash2 } from "lucide-react";
import type { Metadata } from "next";

import { requireUser } from '@/server/auth/session';
import { hasCapability, requireCapability } from '@/server/auth/authorization';
import { getUserImportBatch, getUsers } from '@/features/users/queries';
import { getAcademicUnits } from '@/features/academic/units';
import { applyUserImportAction, createUserAction, deleteUserAction, previewUserImportAction, resetUserMfaAction, setUserMfaRequiredAction, setUserStatusAction, unlockUserAction, revokeUserSessionsAction } from '@/features/users/actions';
import { ActionError } from '@/components/shared/action-error';
import { ConfirmSubmitButton } from '@/components/shared/confirm-submit-button';

export const metadata: Metadata = {
  title: "User management | GELA online",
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
  searchParams: Promise<{ error?: string; ref?: string; created?: string; importBatch?: string }>;
}) {
  const actor = await requireUser();
  await requireCapability('user.read');
  const readonly = !await hasCapability('user.write');
  const [allUsers, units] = await Promise.all([getUsers(), getAcademicUnits()]);
  const campuses = units.filter((unit) => unit.active && ['campus', 'school'].includes(unit.type));
  const { error, ref, created, importBatch } = await searchParams;
  const batch = importBatch ? await getUserImportBatch(importBatch, actor.id) : null;
  const importIssues = batch ? JSON.parse(batch.issuesJson) as Array<{ row: number; message: string }> : [];
const isEnglish = actor.locale.startsWith("en");
  const copy = isEnglish ? { title: "User management", users: "users", export: "Export CSV", created: "User created.", exists: "A user with this email already exists.", validation: "Fill in all fields. Password must be at least 6 characters.", preview: "CSV preview", rows: "Rows", issues: "Issues", apply: "Apply import", previewFile: "Preview CSV/XLSX", create: "Create user", add: "Create user", fullName: "Full name", password: "Password", studentCode: "Student code", teacherCode: "Teacher code", active: "Active", pending: "Pending", suspended: "Suspended", archived: "Archived", graduated: "Graduated", left: "Left", name: "Name", email: "Email", role: "Role", status: "Status", actions: "Actions", campus: "Campus", unassigned: "Unassigned", delete: "Delete", deleteConfirm: "Permanently delete this user? This cannot be undone.", deletePending: "Deleting...", resetMfa: "Reset MFA", requireMfa: "Require MFA", mfaRequired: "MFA required" } : { title: "Quản lý người dùng", users: "người dùng", export: "Xuất CSV", created: "Tạo người dùng thành công.", exists: "Email này đã tồn tại.", validation: "Hãy điền đủ thông tin. Mật khẩu cần ít nhất 6 ký tự.", preview: "Xem trước CSV", rows: "Dòng", issues: "Lỗi", apply: "Áp dụng import", previewFile: "Xem trước CSV/XLSX", create: "Tạo người dùng", add: "Tạo người dùng", fullName: "Họ tên", password: "Mật khẩu", studentCode: "Mã học sinh", teacherCode: "Mã giáo viên", active: "Hoạt động", pending: "Chờ duyệt", suspended: "Tạm ngưng", archived: "Đã lưu trữ", graduated: "Đã tốt nghiệp", left: "Đã nghỉ", name: "Họ tên", email: "Email", role: "Vai trò", status: "Trạng thái", actions: "Thao tác", campus: "Cơ sở", unassigned: "Chưa phân công", delete: "Xóa", deleteConfirm: "Xóa vĩnh viễn người dùng này? Không thể hoàn tác.", deletePending: "Đang xóa...", resetMfa: "Đặt lại MFA", requireMfa: "Bắt buộc MFA", mfaRequired: "MFA bắt buộc" };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.24em] text-gela-green">Admin</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">{copy.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-black text-slate-600">
            {allUsers.length} {copy.users}
          </span>
          <a href='/api/users/export' className='rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700'>{copy.export}</a>
        </div>
      </div>

      {created ? (
        <p className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          {copy.created}
        </p>
      ) : null}

      <ActionError code={error} locale={actor.locale} reference={ref} />

      {readonly ? (
        <p className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-700">
          Tài khoản quản lý chỉ được xem danh sách, không được tạo hoặc xóa người dùng.
        </p>
      ) : null}
      <form action="/api/users/export" method="get" className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-4 shadow"><select name="role" className="rounded-lg border px-2 py-1 text-sm"><option value="">All roles</option><option value="student">Student</option><option value="teacher">Teacher</option><option value="parent">Parent</option></select><select name="status" className="rounded-lg border px-2 py-1 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="archived">Archived</option><option value="graduated">Graduated</option><option value="left">Left</option></select>{['name', 'email', 'role', 'status', 'studentCode', 'teacherCode', 'campusId'].map((column) => <label key={column} className="text-xs font-bold text-slate-600"><input name="columns" type="checkbox" value={column} defaultChecked /> {column}</label>)}<button className="rounded-xl border px-3 py-2 text-sm font-black">{copy.export}</button></form>
      {batch ? <section className='rounded-2xl bg-white p-5 shadow'><p className='font-black'>{copy.preview}: {batch.id}</p><p className='mt-2 text-sm'>Rows: {JSON.parse(batch.rowsJson).length} · Issues: {importIssues.length}</p>{importIssues.map((issue, index) => <p key={index} className='mt-1 text-sm text-red-600'>Row {issue.row}: {issue.message}</p>)}{!readonly && batch.status === 'preview' && importIssues.length === 0 ? <form action={applyUserImportAction} className='mt-4'><input type='hidden' name='batchId' value={batch.id} /><button className='rounded-xl bg-gela-green px-4 py-2 font-black text-white'>{copy.apply}</button></form> : null}</section> : null}

      {!readonly ? (
      <form action={previewUserImportAction} className='flex gap-3 rounded-2xl bg-white p-5 shadow' encType='multipart/form-data'><input name='file' type='file' accept='.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' required /><input name='idempotencyKey' placeholder='Idempotency key' /><button className='rounded-xl bg-slate-900 px-4 py-2 font-black text-white'>{copy.previewFile}</button></form>
      ) : null}
      {!readonly ? (
      <details className="rounded-[2rem] border border-white/70 bg-white/80 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
        <summary className="cursor-pointer p-6 text-lg font-black text-slate-900 select-none">
          <Plus className="mr-2 inline h-5 w-5 text-gela-green" />
          {isEnglish ? 'Create user' : 'Tạo người dùng'}
        </summary>
        <form action={createUserAction} className="space-y-4 border-t border-slate-100 p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-bold text-slate-700">{copy.fullName}</label>
              <input id="name" name="name" type="text" required className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-bold text-slate-700">Email</label>
              <input id="email" name="email" type="email" required className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-bold text-slate-700">{copy.password}</label>
              <input id="password" name="password" type="password" required minLength={6} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15" />
            </div>
            <div>
              <label htmlFor="roleId" className="mb-1 block text-sm font-bold text-slate-700">{copy.role}</label>
              <select id="roleId" name="roleId" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold outline-none focus:border-gela-green focus:ring-2 focus:ring-gela-green/15">
                <option value="student">{isEnglish ? "Student" : "Học sinh"}</option>
                <option value="teacher">{isEnglish ? "Teacher" : "Giáo viên"}</option>
                <option value="manager">{isEnglish ? "Manager" : "Quản lý"}</option>
                <option value="parent">{isEnglish ? "Parent" : "Phụ huynh"}</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div><label className='mb-1 block text-sm font-bold text-slate-700'>{copy.studentCode}</label><input name='studentCode' className='h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold' /></div>
            <div><label className='mb-1 block text-sm font-bold text-slate-700'>{copy.teacherCode}</label><input name='teacherCode' className='h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold' /></div>
            <div><label className='mb-1 block text-sm font-bold text-slate-700'>{copy.status}</label><select name='status' className='h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold'><option value='active'>{copy.active}</option><option value='pending'>{copy.pending}</option><option value='suspended'>{copy.suspended}</option><option value='archived'>{copy.archived}</option><option value='graduated'>{copy.graduated}</option><option value='left'>{copy.left}</option></select></div>
            <div><label className='mb-1 block text-sm font-bold text-slate-700'>{copy.campus}</label><select name='campusId' className='h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold'><option value=''>{copy.unassigned}</option>{campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}</select></div>
          </div>
          <button type="submit" className="flex h-11 items-center gap-2 rounded-xl bg-gela-green px-5 text-sm font-black text-white shadow-lg shadow-gela-green/20 transition hover:-translate-y-0.5">
            <Plus className="h-4 w-4" />
            Create user
          </button>
        </form>
      </details>
      ) : null}

      {/* User table */}
      <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 shadow-xl shadow-emerald-950/5 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-6 py-4 font-black text-slate-500">{copy.name}</th>
                <th className="px-6 py-4 font-black text-slate-500">{copy.email}</th>
                <th className="px-6 py-4 font-black text-slate-500">{copy.role}</th>
                <th className="px-6 py-4 font-black text-slate-500">{copy.status}</th>
                {!readonly ? <th className="px-6 py-4 font-black text-slate-500">{copy.actions}</th> : null}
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
                  {!readonly ? (
                  <td className="px-6 py-4">
                    <form action={setUserStatusAction} className="mr-2 inline"><input type="hidden" name="userId" value={u.id} /><select name="status" defaultValue={u.status} className="rounded-l-lg border bg-white px-2 py-1 text-xs font-black"><option value="pending">pending</option><option value="active">active</option><option value="suspended">suspended</option><option value="archived">archived</option><option value="graduated">graduated</option><option value="left">left</option></select><button className="rounded-r-lg border border-l-0 px-2 py-1 text-xs font-black">Save</button></form>
                    <form action={unlockUserAction} className="inline"><input type="hidden" name="userId" value={u.id} /><button className="rounded-lg px-2 py-1 text-xs font-black text-slate-500">Unlock</button></form>
                    <form action={revokeUserSessionsAction} className="inline"><input type="hidden" name="userId" value={u.id} /><button className="rounded-lg px-2 py-1 text-xs font-black text-slate-500">Sign out</button></form>
                    <form action={deleteUserAction} className="inline">
                      <input type="hidden" name="userId" value={u.id} />
                      <ConfirmSubmitButton confirmMessage={copy.deleteConfirm} pendingLabel={copy.deletePending} className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-500" title={copy.delete}>
                        <Trash2 className="h-4 w-4" />
                      </ConfirmSubmitButton>
                    </form>
                    <form action={resetUserMfaAction} className='inline'>
                      <input type='hidden' name='userId' value={u.id} />
                      <button type='submit' className='rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600' title={copy.resetMfa}>MFA</button>
                    </form>
                    <form action={setUserMfaRequiredAction} className='inline'>
                      <input type='hidden' name='userId' value={u.id} />
                      <input type='hidden' name='required' value={u.mfaRequired ? 'false' : 'true'} />
                      <button type='submit' disabled={!u.mfaEnabled && !u.mfaRequired} className='rounded-lg px-2 py-1 text-xs font-black text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40'>{u.mfaRequired ? 'MFA bắt buộc' : 'Bắt buộc MFA'}</button>
                    </form>
                  </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
