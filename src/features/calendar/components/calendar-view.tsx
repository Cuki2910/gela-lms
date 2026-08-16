"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock3, Video } from "lucide-react";

type CalendarEvent = {
  id: string;
  courseId: string | null;
  courseTitle?: string | null;
  title: string;
  description: string | null;
  eventType: string;
  eventDate: Date | string | number;
  hasMeetingLink: string | null;
  hasRecording: string | null;
  meetingStatus: string | null;
};

type CalendarViewProps = {
  events: CalendarEvent[];
  timezone?: string;
  locale?: string;
};

type ViewMode = "day" | "week" | "month";

const defaultTimeZone = "Asia/Ho_Chi_Minh";
const vietnameseWeekdayNames = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
function toDate(value: CalendarEvent["eventDate"]) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateParts(value: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return { year: Number(part("year")), month: Number(part("month")), day: Number(part("day")) };
}

function dateKey(value: Date, timezone: string) {
  const { year, month, day } = dateParts(value, timezone);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function startOfWeek(value: Date) {
  const result = new Date(value);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

function addDays(value: Date, days: number) {
  const result = new Date(value);
  result.setDate(result.getDate() + days);
  return result;
}

function formatEventTime(value: CalendarEvent["eventDate"], timezone: string, locale = 'vi-VN') {
  const date = toDate(value);
  if (!date) return locale.startsWith('en') ? "No time" : "Chưa có giờ";
  return new Intl.DateTimeFormat(locale, { timeZone: timezone, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(date);
}

export default function CalendarView({ events, timezone = defaultTimeZone, locale = 'vi-VN' }: CalendarViewProps) {
  const isEnglish = locale.startsWith('en');
  const copy = isEnglish ? { today: 'Today', day: 'Day', week: 'Week', month: 'Month', allCourses: 'All courses', events: 'events', event: 'Event', join: 'Join class', recording: 'Recording' } : { today: 'Hôm nay', day: 'Ngày', week: 'Tuần', month: 'Tháng', allCourses: 'Tất cả khóa học', events: 'lịch', event: 'Sự kiện', join: 'Vào lớp học', recording: 'Bản ghi' };
  const weekdayNames = isEnglish ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : vietnameseWeekdayNames;
  const eventLabels: Record<string, string> = isEnglish ? { live_class: 'Live class', timetable: 'Timetable', deadline: 'Deadline', holiday: 'Holiday' } : { live_class: 'Lớp học', timetable: 'Thời khóa biểu', deadline: 'Hạn nộp', holiday: 'Nghỉ lễ' };
  const now = new Date();
  const [cursor, setCursor] = useState(now);
  const [view, setView] = useState<ViewMode>("month");
  const [courseId, setCourseId] = useState("");
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? "");
  const courses = useMemo(() => [...new Map(events.filter((event) => event.courseId).map((event) => [event.courseId!, event.courseTitle || "Course"])).entries()], [events]);
  const filteredEvents = useMemo(() => events.filter((event) => !courseId || event.courseId === courseId), [courseId, events]);
  const cursorParts = dateParts(cursor, timezone);
  const monthStart = new Date(cursorParts.year, cursorParts.month - 1, 1);
  const monthDays = new Date(cursorParts.year, cursorParts.month, 0).getDate();
  const firstDayIndex = (monthStart.getDay() + 6) % 7;
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(cursor), index));
  const selectedEvent = filteredEvents.find((event) => event.id === selectedEventId) ?? filteredEvents[0] ?? null;

  const eventsForDay = (day: Date) => filteredEvents.filter((event) => {
    const eventDate = toDate(event.eventDate);
    return eventDate && dateKey(eventDate, timezone) === dateKey(day, timezone);
  });

  const visibleEvents = (() => {
    if (view === "day") return eventsForDay(cursor);
    if (view === "week") return weekDays.flatMap(eventsForDay);
    return filteredEvents.filter((event) => {
      const eventDate = toDate(event.eventDate);
      return eventDate && dateParts(eventDate, timezone).year === cursorParts.year && dateParts(eventDate, timezone).month === cursorParts.month;
    });
  })();

  const title = view === "day"
    ? new Intl.DateTimeFormat(locale, { timeZone: timezone, weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(cursor)
    : view === "week"
    ? `${new Intl.DateTimeFormat(locale, { timeZone: timezone, day: "2-digit", month: "2-digit" }).format(weekDays[0])} – ${new Intl.DateTimeFormat(locale, { timeZone: timezone, day: "2-digit", month: "2-digit", year: "numeric" }).format(weekDays[6])}`
    : new Intl.DateTimeFormat(locale, { timeZone: timezone, month: "long", year: "numeric" }).format(cursor);

  function shiftPeriod(direction: number) {
    const next = new Date(cursor);
    if (view === "month") next.setMonth(next.getMonth() + direction);
    else next.setDate(next.getDate() + direction * (view === "week" ? 7 : 1));
    setCursor(next);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
        <div className="space-y-4 rounded-2xl bg-[#e8f5e1] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-gray-800"><CalendarIcon className="h-5 w-5 text-gela-green" />{title}</h2>
            <div className="flex items-center gap-2"><button type="button" onClick={() => shiftPeriod(-1)} aria-label="Previous period" className="rounded-lg border border-white bg-white p-2"><ChevronLeft className="h-4 w-4" /></button><button type="button" onClick={() => setCursor(now)} className="rounded-lg border border-white bg-white px-3 py-2 text-xs font-black">{copy.today}</button><button type="button" onClick={() => shiftPeriod(1)} aria-label="Next period" className="rounded-lg border border-white bg-white p-2"><ChevronRight className="h-4 w-4" /></button></div>
          </div>
          <div className="flex flex-wrap gap-2"><div className="flex rounded-xl bg-white p-1">{(["day", "week", "month"] as ViewMode[]).map((mode) => <button key={mode} type="button" onClick={() => setView(mode)} className={`rounded-lg px-3 py-2 text-xs font-black ${view === mode ? "bg-gela-green text-white" : "text-slate-600"}`}>{mode === "day" ? copy.day : mode === "week" ? copy.week : copy.month}</button>)}</div><select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="rounded-xl border border-white bg-white px-3 py-2 text-xs font-black text-slate-700"><option value="">{copy.allCourses}</option>{courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
        </div>
        {view === "month" ? <div><div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-xs font-black uppercase text-gray-400">{weekdayNames.map((dayName) => <div key={dayName} className="py-2">{dayName}</div>)}</div><div className="mt-2 grid grid-cols-7 gap-2">{Array.from({ length: firstDayIndex + monthDays }, (_, index) => index < firstDayIndex ? null : index - firstDayIndex + 1).map((day, index) => { if (!day) return <div key={`empty-${index}`} className="aspect-square rounded-2xl bg-gray-50/40" />; const date = new Date(cursorParts.year, cursorParts.month - 1, day); const dayEvents = eventsForDay(date); const isToday = dateKey(date, timezone) === dateKey(now, timezone); return <button key={dateKey(date, timezone)} type="button" onClick={() => { setCursor(date); setView("day"); setSelectedEventId(dayEvents[0]?.id ?? ""); }} className={`aspect-square rounded-2xl border p-2 text-left transition ${isToday ? "border-gela-green bg-[#e8f5e1] text-gray-900" : dayEvents.length ? "border-green-100 bg-green-50 text-gray-800 hover:border-gela-green" : "border-gray-100 bg-white text-gray-500 hover:bg-gray-50"}`}><span className="block text-sm font-black">{day}</span>{dayEvents.length ? <span className="mt-2 block truncate rounded-full bg-white px-2 py-1 text-[10px] font-black text-gela-green-dark">{dayEvents.length} {copy.events}</span> : null}</button>; })}</div></div> : <div className="mt-5 space-y-4">{(view === "day" ? [cursor] : weekDays).map((day) => { const dayEvents = eventsForDay(day); return <div key={dateKey(day, timezone)} className="rounded-2xl border border-slate-100 p-4"><h3 className="font-black text-slate-800">{new Intl.DateTimeFormat(locale, { timeZone: timezone, weekday: "long", day: "2-digit", month: "2-digit" }).format(day)}</h3>{dayEvents.length ? <div className="mt-3 space-y-2">{dayEvents.map((event) => <button key={event.id} type="button" onClick={() => setSelectedEventId(event.id)} className={`flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left ${event.id === selectedEvent?.id ? "bg-[#e8f5e1]" : "bg-slate-50"}`}><span className="min-w-0"><span className="block truncate font-bold">{event.title}</span><span className="block text-xs text-slate-500">{event.courseTitle}</span></span><span className="shrink-0 text-xs font-black text-slate-500">{formatEventTime(event.eventDate, timezone, locale)}</span></button>)}</div> : <p className="mt-3 text-sm text-slate-500">Không có lịch.</p>}</div>; })}</div>}
      </section>
      <aside className="space-y-4"><section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="text-lg font-extrabold text-gray-800">Sự kiện đang xem</h3><div className="mt-4 space-y-3">{visibleEvents.length ? visibleEvents.slice(0, 6).map((event) => <button key={event.id} type="button" onClick={() => setSelectedEventId(event.id)} className={`w-full rounded-2xl border p-3 text-left transition ${event.id === selectedEvent?.id ? "border-gela-green bg-[#e8f5e1]" : "border-gray-100 bg-white hover:bg-gray-50"}`}><p className="text-sm font-black text-gray-900">{event.title}</p><p className="mt-1 flex items-center gap-1 text-xs font-bold text-gray-500"><Clock3 className="h-3.5 w-3.5" />{formatEventTime(event.eventDate, timezone, locale)}</p></button>) : <p className="rounded-2xl bg-gray-50 p-4 text-sm font-semibold text-gray-500">Chưa có lịch học.</p>}</div></section>{selectedEvent ? <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><span className="rounded-full bg-[#e8f5e1] px-3 py-1 text-xs font-black text-gela-green-dark">{eventLabels[selectedEvent.eventType] ?? copy.event}</span><h3 className="mt-3 text-lg font-extrabold text-gray-900">{selectedEvent.title}</h3><p className="mt-2 text-sm font-bold text-gray-500">{formatEventTime(selectedEvent.eventDate, timezone, locale)}</p>{selectedEvent.courseTitle ? <p className="mt-1 text-xs font-bold text-slate-400">{selectedEvent.courseTitle}</p> : null}{selectedEvent.description ? <p className="mt-4 text-sm font-semibold leading-6 text-gray-600">{selectedEvent.description}</p> : null}{selectedEvent.eventType === "live_class" && selectedEvent.hasMeetingLink && selectedEvent.meetingStatus !== "cancelled" ? <a href={`/api/live-classes/${selectedEvent.id}/join`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gela-green px-4 py-3 text-sm font-black text-white"><Video className="h-4 w-4" />{copy.join}</a> : null}{selectedEvent.eventType === "live_class" && selectedEvent.hasRecording ? <a href={`/api/live-classes/${selectedEvent.id}/recording`} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-gela-green px-4 py-3 text-sm font-black text-gela-green-dark">{copy.recording}</a> : null}</section> : null}</aside>
    </div>
  );
}
