import React from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card px-6 py-4 flex items-center justify-between">
        <span className="font-bold text-lg">GELA LMS</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">Welcome Back</span>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="w-64 border-r bg-card p-4 hidden md:block">
          <nav className="flex flex-col gap-2">
            <a href="/" className="hover:bg-accent px-3 py-2 rounded-md text-sm font-medium">Dashboard</a>
            <a href="/courses" className="hover:bg-accent px-3 py-2 rounded-md text-sm font-medium">Courses</a>
            <a href="/calendar" className="hover:bg-accent px-3 py-2 rounded-md text-sm font-medium">Calendar</a>
            <a href="/messages" className="hover:bg-accent px-3 py-2 rounded-md text-sm font-medium">Messages</a>
            <a href="/profile" className="hover:bg-accent px-3 py-2 rounded-md text-sm font-medium">Profile</a>
          </nav>
        </aside>
        <main className="flex-1 p-6 bg-muted/20">{children}</main>
      </div>
    </div>
  );
}
