"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BookOpen, Calendar, Home, Mail, User } from "lucide-react";

const navItems = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/gradebook", label: "Grades", icon: Award },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/messages", label: "Messages", icon: Mail },
  { href: "/profile", label: "Profile", icon: User },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-[min(92vw,520px)] items-center justify-between gap-1 rounded-[1.75rem] border border-white/70 bg-white/90 p-2 shadow-2xl shadow-emerald-950/15 backdrop-blur-2xl">
      {navItems.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={label}
            href={href}
            className={`group flex h-11 items-center justify-center gap-2 rounded-2xl px-3 text-sm font-black transition hover:-translate-y-0.5 hover:bg-[#72bf44] hover:text-white ${active ? "min-w-28 bg-[#72bf44] text-white shadow-lg shadow-[#72bf44]/30" : "w-11 text-slate-500"}`}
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
