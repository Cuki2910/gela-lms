import React from "react";
import Image from "next/image";
import Link from "next/link";
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  Bell,
  BookOpen,
  Calendar,
  ClipboardList,
  FileText,
  Home,
  Link2,
  LogOut,
  Trophy,
  User,
  Users,
} from "lucide-react";

import BottomNav from "@/components/layout/bottom-nav";
import LocaleSwitch from "@/components/layout/locale-switch";
import { PendingSubmitButton } from "@/components/shared/pending-submit-button";
import { FormValidationMessages } from "@/components/shared/form-validation-messages";
import { requireUser } from "@/server/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { getRoleHomeLabel, getRoleNavigation } from "@/features/role-ui";

const navIcons = {
  home: Home,
  courses: BookOpen,
  assignments: FileText,
  grades: Trophy,
  calendar: Calendar,
  notifications: Bell,
  profile: User,
  users: Users,
  links: Link2,
  audit: ClipboardList,
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const pathname = (await headers()).get('x-gela-pathname') ?? '';
  if (user.mustChangePassword && pathname !== '/profile') redirect('/profile?force=1');
  const displayName = user.name ?? user.email;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "GU";
  const isEnglish = user.locale === 'en-US';
  const navItems = getRoleNavigation(user.roleId, user.locale);
  const roleLabel = getRoleHomeLabel(user.roleId, user.locale);

  return (
    <div lang={isEnglish ? 'en' : 'vi'} className="min-h-screen overflow-x-hidden bg-[#f8fbf4] text-slate-900">
      <FormValidationMessages />
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -left-28 -top-24 h-80 w-80 rounded-full bg-gela-green/20 blur-3xl" />
        <div className="absolute right-0 top-28 h-96 w-96 rounded-full bg-gela-gold/25 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-emerald-200/35 blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 px-4 py-3 shadow-sm shadow-emerald-950/5 backdrop-blur-2xl md:px-8">
        <div className="mx-auto flex max-w-7xl items-center gap-4">
          <Link href="/" className="flex items-center gap-3" aria-label="GELA online home">
            <span className="grid h-12 w-20 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
              <Image
                src="/images/gela-logo.png"
                alt="GELA Education"
                width={72}
                height={40}
                priority
                className="h-auto w-auto"
              />
            </span>
            <span className="hidden border-l border-slate-200 pl-3 sm:block">
              <span className="block text-sm font-black tracking-tight text-slate-900">GELA online</span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-gela-green">LMS</span>
            </span>
          </Link>


          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <nav className="hidden items-center gap-1 xl:flex">
              {navItems.map((item) => {
                const Icon = navIcons[item.icon];

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex h-11 items-center gap-2 rounded-2xl px-3 text-sm font-extrabold text-slate-600 transition hover:bg-[#e8f5e1] hover:text-gela-green-dark"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <LocaleSwitch isEnglish={isEnglish} returnTo={pathname || '/'} />
            <Link id="dashboard-notifications-link" href="/notifications" className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-gela-green" aria-label={isEnglish ? 'Notifications' : 'Thông báo'}>
              <Bell className="h-5 w-5" />
            </Link>
            <Link href="/profile" className="flex items-center gap-2 rounded-2xl bg-white py-1.5 pl-1.5 pr-3 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gela-gold text-sm font-black text-slate-900">{initials}</span>
              <span className="hidden lg:block">
                <span className="block text-sm font-black leading-none text-slate-800">{displayName}</span>
                <span className="mt-0.5 block text-[10px] font-black uppercase tracking-[0.16em] text-gela-green">{roleLabel}</span>
              </span>
            </Link>
            <form action={logoutAction}>
              <PendingSubmitButton
                pendingLabel={isEnglish ? "Signing out..." : "Dang dang xuat..."}
                type="submit"
                className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-red-500"
                aria-label={isEnglish ? 'Log out' : 'Đăng xuất'}
                title={isEnglish ? 'Log out' : 'Đăng xuất'}
              >
                <LogOut className="h-5 w-5" />
              </PendingSubmitButton>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pt-8">
        {children}
      </main>

      <BottomNav navItems={navItems} />
    </div>
  );
}
