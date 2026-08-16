"use client";

import React, { useState } from "react";
import { User, Award, BookOpen, Star, Calendar, MessageSquare } from "lucide-react";
import { formatDateTime } from "@/lib/date-time";

interface LinkedStudent {
  id: string;
  name: string;
  email: string | null;
  relationship: string;
}

interface CourseProgress {
  courseId: string;
  title: string;
  progress: number;
}

interface GradedItem {
  id: string;
  name: string;
  type: string;
  score: number;
  maxScore: number;
  percentage: number;
  feedback: string;
}

interface CourseGrade {
  courseId: string;
  courseTitle: string;
  finalPercentage: number;
  letterGrade: string;
  stars: number;
  performanceMessage: string;
  themeColor: string;
  items: GradedItem[];
}

interface CalendarEvent {
  id: string;
  title: string;
  eventType: string;
  eventDate: Date | string | number;
}

interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  rate: number;
}

interface AttendanceHistoryItem {
  attendanceDate: string;
  status: string;
  courseTitle: string;
}

interface ReportCard {
  studentId: string;
  progress: CourseProgress[];
  grades: CourseGrade[];
  attendance: AttendanceSummary;
  attendanceHistory: AttendanceHistoryItem[];
  upcomingEvents: CalendarEvent[];
}

interface ParentDashboardProps {
  students: LinkedStudent[];
  reportCards: Record<string, ReportCard>;
  locale: string;
  timezone: string;
}

export default function ParentDashboard({ students, reportCards, locale, timezone }: ParentDashboardProps) {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || "");

  const activeStudent = students.find((s) => s.id === selectedStudentId);
  const activeReportCard = reportCards[selectedStudentId];

  const getSticker = (type: string) => {
    switch (type) {
      case "live_class": return "🎒";
      case "deadline": return "📝";
      default: return "🎉";
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* 1. Welcoming Banner */}
      <div className="bg-gradient-to-r from-gela-green/90 to-gela-green-dark text-white p-8 rounded-[35px] shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="space-y-2 text-center md:text-left">
          <span className="text-xs font-black bg-white/20 backdrop-blur-md px-3 py-1 rounded-full uppercase">
            Cổng thông tin Phụ huynh
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold">
            Kính chào Phụ huynh, <span className="text-gela-gold">Nguyễn Phúc Hải</span>! 👤
          </h2>
          <p className="text-sm text-white/80 max-w-md font-semibold">
            Theo dõi sát sao kết quả học tập và đồng hành cùng bé chinh phục tri thức quốc tế.
          </p>
        </div>

        {/* Linked Children Quick Select selector */}
        <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shrink-0">
          <span className="text-[10px] font-bold text-white/70 block uppercase tracking-wider mb-2">
            Đang theo dõi học sinh:
          </span>
          <div className="flex gap-2">
            {students.map((st) => (
              <button
                key={st.id}
                onClick={() => setSelectedStudentId(st.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                  selectedStudentId === st.id
                    ? "bg-gela-gold text-gray-800"
                    : "bg-white/25 text-white hover:bg-white/35"
                }`}
              >
                👶 {st.name} ({st.relationship === "father" ? "Bố" : st.relationship === "mother" ? "Mẹ" : "Người giám hộ"})
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeStudent ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left / Middle: Course progress & Grade cards */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* A. Progress Grid */}
            <div className="bg-white rounded-[35px] border border-gray-100 p-6 md:p-8 shadow-sm space-y-6">
              <h3 className="font-extrabold text-xl text-gray-800 border-b border-gray-50 pb-3 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-gela-green" />
                Tiến độ học tập của con 📚
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeReportCard.progress.map((prog) => (
                  <div key={prog.courseId} className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100/50 space-y-3">
                    <span className="font-extrabold text-sm text-gray-800 block truncate">
                      {prog.title}
                    </span>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold text-gray-500">
                        <span>Hoàn thành bài giảng:</span>
                        <span className="text-gela-green">{prog.progress}%</span>
                      </div>
                      <div className="h-3 w-full bg-gray-200/50 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gela-green rounded-full transition-all duration-500"
                          style={{ width: `${prog.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className='bg-white rounded-[35px] border border-gray-100 p-6 md:p-8 shadow-sm'>
              <h3 className='font-extrabold text-xl text-gray-800'>Chuyên cần</h3>
              <div className='mt-4 grid grid-cols-3 gap-4 text-center'>
                <div><p className='text-2xl font-black text-gela-green'>{activeReportCard.attendance.rate}%</p><p className='text-xs font-bold text-gray-400'>Có mặt</p></div>
                <div><p className='text-2xl font-black text-gray-800'>{activeReportCard.attendance.total}</p><p className='text-xs font-bold text-gray-400'>Buổi học</p></div>
                <div><p className='text-2xl font-black text-red-500'>{activeReportCard.attendance.absent}</p><p className='text-xs font-bold text-gray-400'>Vắng</p></div>
              </div>
              <div className='mt-5 overflow-hidden rounded-2xl border border-gray-100 text-sm'>
                {activeReportCard.attendanceHistory.length === 0 ? <p className='px-4 py-3 text-slate-500'>No confirmed attendance yet.</p> : activeReportCard.attendanceHistory.map((record) => <div key={`${record.courseTitle}-${record.attendanceDate}`} className='flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 first:border-t-0'><span className='min-w-0 truncate font-bold text-gray-700'>{record.courseTitle}</span><span className='shrink-0 text-xs text-gray-500'>{record.attendanceDate} ? {record.status}</span></div>)}
              </div>
            </div>

            {/* B. Academic Grades Summary list */}
            <div className="bg-white rounded-[35px] border border-gray-100 p-6 md:p-8 shadow-sm space-y-6">
              <h3 className="font-extrabold text-xl text-gray-800 border-b border-gray-50 pb-3 flex items-center gap-2">
                <Award className="w-5 h-5 text-gela-green" />
                Sổ điểm và Nhận xét học lực 🏆
              </h3>

              <div className="space-y-6">
                {activeReportCard.grades.map((grd) => (
                  <div key={grd.courseId} className="border border-gray-100 rounded-3xl p-5 md:p-6 space-y-4 hover:border-gray-200 transition-colors">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-50 pb-3">
                      <div>
                        <h4 className="font-black text-gray-800 text-base leading-tight">
                          {grd.courseTitle}
                        </h4>
                        <div className="flex gap-1.5 mt-1.5">
                          {[1, 2, 3].map((star) => (
                            <Star 
                              key={star}
                              className={`w-5 h-5 ${
                                star <= grd.stars ? "text-gela-gold fill-gela-gold" : "text-gray-200"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Score circle indicator */}
                      <div className="bg-gray-50 px-4 py-2 rounded-xl border border-gray-100 flex items-center gap-3">
                        <span className="text-2xl font-black text-gray-800">{grd.finalPercentage.toFixed(0)}%</span>
                        <div className="text-left leading-none">
                          <span className="text-[9px] font-bold text-gray-400 block uppercase">Xếp loại</span>
                          <span className="text-xs font-black text-gela-green">Hạng {grd.letterGrade}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-gray-600 italic">
                      💡 Nhận xét: {grd.performanceMessage}
                    </p>

                    {/* Graded elements mapping */}
                    <div className="space-y-3 pt-2">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                        Chi tiết bài làm:
                      </span>
                      {grd.items.map((item) => (
                        <div 
                          key={item.id}
                          className="flex justify-between items-center bg-gray-50/50 px-4 py-3 rounded-xl border border-gray-100/50 text-xs font-semibold text-gray-700"
                        >
                          <div className="space-y-1">
                            <span className="font-bold">{item.name}</span>
                            <span className="text-[9px] font-bold text-gray-400 block italic leading-none">
                              Lời phê: {item.feedback}
                            </span>
                          </div>
                          <span className="font-extrabold shrink-0 text-gray-600 bg-white px-3 py-1.5 rounded-lg border border-gray-100">
                            {item.score} / {item.maxScore} ({item.percentage.toFixed(0)}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Section: Scheduled deadines */}
          <div className="space-y-6">
            
            {/* Upcoming Deadlines */}
            <div className="bg-white rounded-[35px] border border-gray-100 p-6 shadow-sm space-y-6">
              <h3 className="font-extrabold text-xl text-gray-800 border-b border-gray-50 pb-3 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gela-green" />
                Lịch học sắp tới 📅
              </h3>

              <div className="space-y-4">
                {activeReportCard.upcomingEvents.map((evt) => (
                  <div key={evt.id} className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100 flex items-start gap-3">
                    <span className="text-2xl">{getSticker(evt.eventType)}</span>
                    <div className="space-y-1 flex-1 min-w-0">
                      <h4 className="font-extrabold text-gray-800 text-xs truncate leading-normal">
                        {evt.title}
                      </h4>
                      <span className="text-[10px] font-bold text-gray-400 block">
                        {formatDateTime(evt.eventDate, locale, timezone)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Contacts Teacher info */}
            <div className="bg-gela-gold/10 border-2 border-gela-gold/50 rounded-[35px] p-6 space-y-4 shadow-sm relative overflow-hidden group">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gela-gold text-gray-800 rounded-full shadow-sm shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-gray-800 text-sm">Liên hệ GELA</h4>
                  <p className="text-[10px] text-gray-500 font-semibold leading-normal">Trao đổi tình hình học tập của con.</p>
                </div>
              </div>
              <p className="text-xs font-semibold text-gray-600 leading-normal">
                Phụ huynh vui lòng liên hệ bộ phận hỗ trợ GELA qua 028 3836 1663 hoặc info@gela.edu.vn.
              </p>
            </div>

          </div>
        </div>
      ) : (
        <div className="bg-white rounded-[30px] border border-gray-100 p-12 text-center shadow-sm max-w-lg mx-auto">
          <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="font-bold text-gray-800">Không tìm thấy tài khoản học sinh</h3>
          <p className="text-sm text-gray-500 mt-2">
            Vui lòng liên hệ với nhà trường để thiết lập tài khoản học tập liên kết với bé.
          </p>
        </div>
      )}
    </div>
  );
}
