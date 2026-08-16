"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Bell, BookOpen, Calendar, ClipboardList, FileText, Home, Link2, User, Users } from "lucide-react";

type BottomNavItem = {
  href: string;
  label: string;
  icon: "home" | "courses" | "assignments" | "grades" | "calendar" | "notifications" | "profile" | "users" | "links" | "audit";
  exact?: boolean;
};

const icons = {
  home: Home,
  courses: BookOpen,
  assignments: FileText,
  grades: Award,
  calendar: Calendar,
  notifications: Bell,
  profile: User,
  users: Users,
  links: Link2,
  audit: ClipboardList,
};

export default function BottomNav({ navItems }: { navItems: BottomNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-[min(92vw,560px)] items-center gap-1 overflow-x-auto rounded-[1.75rem] border border-white/70 bg-white/90 p-2 shadow-2xl shadow-emerald-950/15 backdrop-blur-2xl xl:hidden">
      {navItems.map(({ href, label, icon, exact }) => {
        const Icon = icons[icon];
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={label}
            href={href}
            className={`group flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl px-3 text-sm font-black transition hover:-translate-y-0.5 hover:bg-gela-green hover:text-white ${active ? "min-w-28 bg-gela-green text-white shadow-lg shadow-gela-green/30" : "w-11 text-slate-500"}`}
            aria-label={label}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {active ? <span className="hidden sm:inline">{label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
