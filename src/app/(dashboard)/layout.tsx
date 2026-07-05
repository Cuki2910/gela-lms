import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Fullscreen,
  Globe2,
  HelpCircle,
  Home,
  LogOut,
  Mail,
  Search,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";

import { requireUser, hasRole } from "@/server/auth/session";
import { logoutAction } from "@/features/auth/actions";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/gradebook", label: "Stars", icon: Award },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/messages", label: "Mail", icon: Mail },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/", label: "Help", icon: HelpCircle },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const displayName = user.name ?? user.email;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "GU";
  const isAdmin = hasRole(user, "admin");

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fbf4] text-slate-900">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -left-28 -top-24 h-80 w-80 rounded-full bg-[#72bf44]/20 blur-3xl" />
        <div className="absolute right-0 top-28 h-96 w-96 rounded-full bg-[#ffd101]/25 blur-3xl" />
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
              <span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-[#72bf44]">LMS</span>
            </span>
          </Link>

          <label htmlFor="site-search" className="ml-auto hidden h-12 max-w-xl flex-1 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 shadow-sm md:flex">
            <Search className="h-5 w-5 text-slate-400" />
            <input
              id="site-search"
              name="q"
              className="w-full bg-transparent text-sm font-semibold outline-none placeholder:text-slate-400"
              placeholder="Search anything here"
            />
          </label>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            {isAdmin ? (
              <Link
                href="/admin/users"
                className="hidden h-11 items-center gap-2 rounded-2xl bg-white px-3 text-sm font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-red-500 md:flex"
                title="Admin Panel"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            ) : null}
            <button className="hidden h-11 items-center gap-2 rounded-2xl bg-white px-3 text-sm font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-[#72bf44] md:flex">
              <Globe2 className="h-4 w-4" />
              EN
            </button>
            <button className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-[#72bf44]" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </button>
            <Link href="/profile" className="flex items-center gap-2 rounded-2xl bg-white py-1.5 pl-1.5 pr-3 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#ffd101] text-sm font-black text-slate-900">{initials}</span>
              <span className="hidden text-sm font-black text-slate-800 lg:block">{displayName}</span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:text-red-500"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pt-8">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-[min(92vw,680px)] items-center justify-between rounded-[2rem] border border-white/70 bg-white/80 p-2 shadow-2xl shadow-emerald-950/15 backdrop-blur-2xl">
        {navItems.map(({ href, label, icon: Icon }, index) => (
          <Link
            key={label}
            href={href}
            className={`group grid h-12 w-12 place-items-center rounded-2xl transition hover:-translate-y-1 hover:bg-[#72bf44] hover:text-white ${index === 0 ? "bg-[#72bf44] text-white shadow-lg shadow-[#72bf44]/30" : "text-slate-500"}`}
            aria-label={label}
          >
            {label === "Courses" ? <Fullscreen className="hidden" aria-hidden="true" /> : null}
            <Icon className="h-5 w-5" />
          </Link>
        ))}
        <Link href="/" className="grid h-12 w-12 place-items-center rounded-2xl text-slate-500 transition hover:-translate-y-1 hover:bg-[#72bf44] hover:text-white" aria-label="Fullscreen">
          <Fullscreen className="h-5 w-5" />
        </Link>
        <Link href="/profile" className="grid h-12 w-12 place-items-center rounded-2xl text-slate-500 transition hover:-translate-y-1 hover:bg-[#72bf44] hover:text-white" aria-label="Settings">
          <Settings className="h-5 w-5" />
        </Link>
      </nav>
    </div>
  );
}
