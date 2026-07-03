import React from "react";
import Image from "next/image";
import { BookOpen, Award, Calendar, MessageSquare, User, LayoutDashboard, LogOut } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50/50">
      {/* 1. Header with Gela branding */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Image 
            src="/images/logo.png" 
            alt="GELA Logo" 
            width={72} 
            height={39} 
            className="w-auto h-auto"
          />
          <span className="font-extrabold text-xl text-gray-800 tracking-tight border-l border-gray-200 pl-3 hidden sm:inline">
            GELA online
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#ffd101] flex items-center justify-center font-bold text-sm text-gray-800 shadow-sm border border-white">
              KN
            </div>
            <span className="text-sm font-bold text-gray-700 hidden md:inline">Khang Nguyễn Phúc</span>
          </div>
          <a 
            href="/login"
            className="p-2 text-gray-400 hover:text-red-500 rounded-xl hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </a>
        </div>
      </header>

      <div className="flex flex-1">
        {/* 2. Sidebar Navigation */}
        <aside className="w-64 border-r border-gray-100 bg-white p-6 hidden md:block shrink-0">
          <nav className="flex flex-col gap-2.5">
            <a 
              href="/" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <LayoutDashboard className="w-5 h-5 text-[#72bf44]" />
              Trang chủ 🏠
            </a>
            <a 
              href="/courses" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <BookOpen className="w-5 h-5 text-[#72bf44]" />
              Môn học 📚
            </a>
            <a 
              href="/gradebook" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <Award className="w-5 h-5 text-[#72bf44]" />
              Sổ điểm 🏆
            </a>
            <a 
              href="/parent" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <User className="w-5 h-5 text-[#72bf44]" />
              Phụ huynh 👤
            </a>
            <a 
              href="/calendar" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <Calendar className="w-5 h-5 text-[#72bf44]" />
              Lịch học 📅
            </a>
            <a 
              href="/messages" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <MessageSquare className="w-5 h-5 text-[#72bf44]" />
              Tin nhắn 💬
            </a>
            <a 
              href="/profile" 
              className="flex items-center gap-3 text-gray-600 hover:text-[#72bf44] hover:bg-[#e8f5e1]/50 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all"
            >
              <User className="w-5 h-5 text-[#72bf44]" />
              Hồ sơ 👤
            </a>
          </nav>
        </aside>

        {/* 3. Main content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
