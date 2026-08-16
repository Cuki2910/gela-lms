"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, Clock3, Video } from "lucide-react";

type CalendarEvent = {
  id: string;
  title: string;
  description: string | null;
  eventType: string;
  eventDate: Date | string | number;
  hasMeetingLink: string | null;
  hasRecording: string | null;
  meetingStatus: string | null;
};

type KidCalendarProps = {
  events: CalendarEvent[];
  locale?: string;
  timezone?: string;
};

const monthNames = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

const weekdayNames = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const eventLabels: Record<string, string> = {
  live_class: "Lớp học",
  deadline: "Hạn nộp",
  holiday: "Nghỉ lễ",
};

function toDate(value: CalendarEvent["eventDate"]) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatEventTime(value: CalendarEvent["eventDate"], locale: string, timezone: string) {
  const date = toDate(value);
  if (!date) return "Chưa có giờ";
  return new Intl.DateTimeFormat(locale, {
    timeZone: timezone,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function KidCalendar({ events, locale = "vi-VN", timezone = "Asia/Ho_Chi_Minh" }: KidCalendarProps) {
  const now = new Date();
  const [currentYear] = useState(now.getFullYear());
  const [currentMonth] = useState(now.getMonth());
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? null);

  const dayCells = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayRaw = new Date(currentYear, currentMonth, 1).getDay();
    const firstDayIndex = firstDayRaw === 0 ? 6 : firstDayRaw - 1;
    return [...Array(firstDayIndex).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  }, [currentMonth, currentYear]);

  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0] ?? null;

  function getDayEvents(day: number) {
    return events.filter((event) => {
      const date = toDate(event.eventDate);
      return date?.getFullYear() === currentYear && date.getMonth() === currentMonth && date.getDate() === day;
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#e8f5e1] px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-gray-800">
            <CalendarIcon className="h-5 w-5 text-gela-green" />
            {monthNames[currentMonth]} - {currentYear}
          </h2>
          <span className="rounded-full bg-gela-green px-3 py-1 text-xs font-black uppercase text-white">Lịch</span>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-xs font-black uppercase text-gray-400">
          {weekdayNames.map((dayName) => (
            <div key={dayName} className="py-2">
              {dayName}
            </div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-2">
          {dayCells.map((day, index) => {
            if (day === null) return <div key={`empty-${index}`} className="aspect-square rounded-2xl bg-gray-50/40" />;

            const dayEvents = getDayEvents(day);
            const isToday = now.getDate() === day && now.getMonth() === currentMonth && now.getFullYear() === currentYear;

            return (
              <button
                key={`day-${day}`}
                type="button"
                onClick={() => dayEvents[0] && setSelectedEventId(dayEvents[0].id)}
                className={`aspect-square rounded-2xl border p-2 text-left transition ${
                  isToday
                    ? "border-gela-green bg-[#e8f5e1] text-gray-900"
                    : dayEvents.length > 0
                      ? "border-green-100 bg-green-50 text-gray-800 hover:border-gela-green"
                      : "border-gray-100 bg-white text-gray-500 hover:bg-gray-50"
                }`}
              >
                <span className="block text-sm font-black">{day}</span>
                {dayEvents.length > 0 ? (
                  <span className="mt-2 block truncate rounded-full bg-white px-2 py-1 text-[10px] font-black text-gela-green-dark">
                    {dayEvents.length} lịch
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-extrabold text-gray-800">Sự kiện gần nhất</h3>
          <div className="mt-4 space-y-3">
            {events.length > 0 ? (
              events.slice(0, 6).map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => setSelectedEventId(event.id)}
                  className={`w-full rounded-2xl border p-3 text-left transition ${
                    event.id === selectedEvent?.id ? "border-gela-green bg-[#e8f5e1]" : "border-gray-100 bg-white hover:bg-gray-50"
                  }`}
                >
                  <p className="text-sm font-black text-gray-900">{event.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-bold text-gray-500">
                    <Clock3 className="h-3.5 w-3.5" />
                    {formatEventTime(event.eventDate, locale, timezone)}
                  </p>
                </button>
              ))
            ) : (
              <p className="rounded-2xl bg-gray-50 p-4 text-sm font-semibold text-gray-500">Chưa có lịch học.</p>
            )}
          </div>
        </section>

        {selectedEvent ? (
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <span className="rounded-full bg-[#e8f5e1] px-3 py-1 text-xs font-black text-gela-green-dark">
              {eventLabels[selectedEvent.eventType] ?? "Sự kiện"}
            </span>
            <h3 className="mt-3 text-lg font-extrabold text-gray-900">{selectedEvent.title}</h3>
            <p className="mt-2 text-sm font-bold text-gray-500">{formatEventTime(selectedEvent.eventDate, locale, timezone)}</p>
            {selectedEvent.description ? <p className="mt-4 text-sm font-semibold leading-6 text-gray-600">{selectedEvent.description}</p> : null}
            {selectedEvent.eventType === "live_class" && selectedEvent.hasMeetingLink && selectedEvent.meetingStatus !== "cancelled" ? (
              <a href={`/api/live-classes/${selectedEvent.id}/join`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gela-green px-4 py-3 text-sm font-black text-white">
                <Video className="h-4 w-4" />
                Vào lớp học
              </a>
            ) : null}
            {selectedEvent.eventType === "live_class" && selectedEvent.hasRecording ? <a href={`/api/live-classes/${selectedEvent.id}/recording`} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-gela-green px-4 py-3 text-sm font-black text-gela-green-dark">Recording</a> : null}
          </section>
        ) : null}
      </aside>
    </div>
  );
}
