"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info } from "lucide-react";

interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  eventType: string; // 'live_class' | 'deadline' | 'holiday'
  eventDate: Date;
}

interface KidCalendarProps {
  events: CalendarEvent[];
}

export default function KidCalendar({ events }: KidCalendarProps) {
  const now = new Date();
  const [currentYear] = useState(now.getFullYear());
  const [currentMonth] = useState(now.getMonth()); // 0-indexed

  const monthNames = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
    "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
  ];

  // Helper: get number of days in current month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Helper: get first day of month (0 = Sun, 1 = Mon, etc.)
  // We want to map it to Mon-indexed (0 = Mon, 6 = Sun)
  const firstDayIndexRaw = new Date(currentYear, currentMonth, 1).getDay();
  const firstDayIndex = firstDayIndexRaw === 0 ? 6 : firstDayIndexRaw - 1;

  // Selected event for info popup
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  // Generate calendar days grid array
  const dayCells = [];
  for (let i = 0; i < firstDayIndex; i++) {
    dayCells.push(null); // empty cells before first day
  }
  for (let i = 1; i <= daysInMonth; i++) {
    dayCells.push(i);
  }

  const getDayEvents = (day: number) => {
    return events.filter(e => {
      const d = new Date(e.eventDate);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth && d.getDate() === day;
    });
  };

  const getSticker = (type: string) => {
    switch (type) {
      case "live_class": return "🎒";
      case "deadline": return "📝";
      case "holiday": return "🎉";
      default: return "⭐";
    }
  };

  const weekdayNames = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-5xl mx-auto">
      
      {/* Left panel: Calendar Grid */}
      <div className="lg:col-span-2 bg-white rounded-[35px] border border-gray-100 p-6 md:p-8 shadow-md space-y-6">
        
        {/* Month Header Banner */}
        <div className="flex justify-between items-center bg-[#e8f5e1] px-6 py-4 rounded-2xl">
          <h2 className="text-xl font-extrabold text-gray-800 flex items-center gap-2 leading-none">
            <CalendarIcon className="w-5 h-5 text-[#72bf44]" />
            {monthNames[currentMonth]} - Năm {currentYear}
          </h2>
          <span className="text-xs font-black bg-[#72bf44] text-white px-3 py-1 rounded-full uppercase">
            Học tập
          </span>
        </div>

        {/* Days grid */}
        <div className="space-y-2">
          {/* Weekday titles */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-black text-gray-400 uppercase tracking-wider">
            {weekdayNames.map((dayName, idx) => (
              <div key={idx} className="py-2">
                {dayName}
              </div>
            ))}
          </div>

          {/* Calendar day cells */}
          <div className="grid grid-cols-7 gap-2">
            {dayCells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="aspect-square bg-gray-50/20 rounded-2xl" />;
              }

              const dayEvents = getDayEvents(day);
              const isToday = now.getDate() === day && now.getMonth() === currentMonth && now.getFullYear() === currentYear;

              return (
                <div
                  key={`day-${day}`}
                  onClick={() => dayEvents.length > 0 && setSelectedEvent(dayEvents[0])}
                  className={`aspect-square rounded-2xl border p-2 flex flex-col justify-between items-center transition-all cursor-pointer select-none relative group ${
                    isToday
                      ? "border-[#72bf44] bg-[#e8f5e1]/40 font-black text-gray-800"
                      : dayEvents.length > 0
                      ? "border-green-100 bg-green-50/20 hover:bg-green-50 text-gray-700 hover:shadow-md"
                      : "border-gray-50 bg-white hover:bg-gray-50 text-gray-500"
                  }`}
                >
                  <span className="text-xs md:text-sm font-bold">{day}</span>
                  
                  {/* Event Sticker Badge */}
                  {dayEvents.length > 0 && (
                    <div className="text-lg md:text-xl transform group-hover:scale-110 transition-transform">
                      {getSticker(dayEvents[0].eventType)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right panel: Event details */}
      <div className="space-y-6">
        
        {/* Info panel */}
        <div className="bg-white rounded-[35px] border border-gray-100 p-6 shadow-md space-y-6 h-full flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="font-extrabold text-xl text-gray-800 border-b border-gray-50 pb-3 flex items-center gap-2">
              <Info className="w-5 h-5 text-[#72bf44]" />
              Chi tiết hoạt động
            </h3>

            {selectedEvent ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">
                    {getSticker(selectedEvent.eventType)}
                  </span>
                  <div>
                    <span className="text-[10px] font-black uppercase text-gray-400 block">
                      Loại sự kiện
                    </span>
                    <span className="text-xs font-black text-[#5ea338] bg-[#e8f5e1] px-2.5 py-0.5 rounded-full inline-block">
                      {selectedEvent.eventType === "live_class" && "Lớp học Online"}
                      {selectedEvent.eventType === "deadline" && "Hạn nộp bài"}
                      {selectedEvent.eventType === "holiday" && "Ngày nghỉ lễ"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <h4 className="font-extrabold text-gray-800 text-base leading-tight">
                    {selectedEvent.title}
                  </h4>
                  <p className="text-xs font-bold text-gray-400">
                    Thời gian: {new Date(selectedEvent.eventDate).toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })} - Ngày {new Date(selectedEvent.eventDate).getDate()}
                  </p>
                </div>

                <p className="text-sm font-semibold text-gray-500 leading-relaxed bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  {selectedEvent.description || "Không có mô tả chi tiết."}
                </p>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400 space-y-2">
                <span className="text-4xl block">👉</span>
                <p className="text-xs font-bold leading-normal">
                  Bé hãy nhấp chuột vào ngày có chứa **nhãn dán** 🎒 📝 🎉 trên lịch để xem chi tiết hoạt động học tập nhé!
                </p>
              </div>
            )}
          </div>

          {/* Sticker Legend guide */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-2.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              Chú giải nhãn dán:
            </span>
            <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-gray-600">
              <div className="flex flex-col items-center">
                <span className="text-xl">🎒</span>
                <span>Lớp học</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xl">📝</span>
                <span>Hạn nộp</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xl">🎉</span>
                <span>Ngày nghỉ</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
