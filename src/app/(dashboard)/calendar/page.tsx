import React from "react";
import { getCalendarEventsForUser } from "@/features/calendar/queries";
import KidCalendar from "@/features/calendar/components/kid-calendar";
import { Calendar as CalendarIcon } from "lucide-react";
import { requireUser } from "@/server/auth/session";

export default async function CalendarPage() {
  const user = await requireUser();
  const events = await getCalendarEventsForUser(user.id);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
          <CalendarIcon className="text-[#72bf44] w-8 h-8" />
          Lịch Học Của Bé 📅
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Bé hãy theo dõi lịch học trực tuyến và hạn nộp bài tập hàng tuần của mình tại đây nhé!
        </p>
      </div>

      <KidCalendar events={events} />
    </div>
  );
}
