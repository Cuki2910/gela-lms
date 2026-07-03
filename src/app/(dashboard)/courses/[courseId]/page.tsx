import React from "react";
import Image from "next/image";
import { ArrowLeft, PlayCircle, FileText, CheckCircle2, Circle, AlertCircle, HelpCircle } from "lucide-react";

export default function CourseDetailPage({
  params,
}: {
  params: { courseId: string };
}) {
  const courseTitle = params.courseId === "english-1" ? "Grade 1 English" : "Grade 1 Maths & Science";
  
  // Mock data for lessons within Grade 1 English
  const lessons = [
    {
      id: "lesson-1",
      week: "Tuần 34",
      title: "Lesson 2: Daily Routines & Actions",
      progress: "4 / 4",
      completed: true,
      activities: [
        { id: "act-1", title: "Video bài giảng: Daily Actions 🎥", type: "video", done: true },
        { id: "act-2", title: "Flashcard ôn tập từ vựng 📇", type: "document", done: true },
        { id: "act-3", title: "Bài tập thực hành: Match the Words 📝", type: "assignment", done: true },
        { id: "act-4", title: "Trắc nghiệm ngắn: Daily Routines 🏆", type: "quiz", done: true }
      ]
    },
    {
      id: "lesson-2",
      week: "Tuần 35",
      title: "Lesson 1: In the Classroom",
      progress: "2 / 4",
      completed: false,
      activities: [
        { id: "act-5", title: "Video bài giảng: Classroom objects 🎥", type: "video", done: true },
        { id: "act-6", title: "Đọc sách giáo khoa trang 45-48 📖", type: "document", done: true },
        { id: "act-7", title: "Bài tập về nhà: Draw your Classroom 📝", type: "assignment", done: false },
        { id: "act-8", title: "Trắc nghiệm từ vựng: School items 🏆", type: "quiz", done: false }
      ]
    },
    {
      id: "lesson-3",
      week: "Tuần 35",
      title: "Lesson 2: Speaking practice - Asking for things",
      progress: "0 / 3",
      completed: false,
      activities: [
        { id: "act-9", title: "Video hội thoại mẫu: 'May I borrow...' 🎥", type: "video", done: false },
        { id: "act-10", title: "Mẫu câu đàm thoại 🗣️", type: "document", done: false },
        { id: "act-11", title: "Ghi âm bài đọc hội thoại (Audio) 🎧", type: "assignment", done: false }
      ]
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Navigation Header */}
      <div className="flex items-center gap-4">
        <a 
          href="/courses" 
          className="p-3 bg-white hover:bg-gray-100 text-gray-600 rounded-2xl border border-gray-100 shadow-sm transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </a>
        <div>
          <span className="text-xs font-bold text-[#72bf44] uppercase tracking-wider">Khóa học của tôi</span>
          <h1 className="text-3xl font-extrabold text-gray-800 leading-none mt-1">
            {courseTitle} 📚
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Lesson Path list */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-gray-800">
            Hành trình học tập của bé 🗺️
          </h2>

          <div className="space-y-6">
            {lessons.map((lesson, idx) => (
              <div 
                key={lesson.id}
                className={`bg-white rounded-[30px] border p-6 shadow-sm transition-all ${
                  lesson.completed 
                    ? "border-green-100 bg-gradient-to-br from-white to-green-50/10" 
                    : "border-gray-100"
                }`}
              >
                {/* Lesson Header */}
                <div className="flex justify-between items-start border-b border-gray-50 pb-4 mb-4">
                  <div>
                    <span className="text-xs font-extrabold text-[#72bf44] bg-[#e8f5e1] px-3 py-1 rounded-full">
                      {lesson.week}
                    </span>
                    <h3 className="text-lg font-bold text-gray-800 mt-2">
                      {lesson.title}
                    </h3>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-500">
                      Đã xong: {lesson.progress}
                    </span>
                    {lesson.completed ? (
                      <CheckCircle2 className="w-6 h-6 text-[#72bf44] fill-green-100" />
                    ) : (
                      <Circle className="w-6 h-6 text-gray-300" />
                    )}
                  </div>
                </div>

                {/* Activities list */}
                <div className="space-y-3">
                  {lesson.activities.map((act) => (
                    <div 
                      key={act.id}
                      className="flex justify-between items-center p-3.5 bg-gray-50/50 rounded-2xl border border-gray-100/50 hover:bg-white hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-1.5 rounded-full ${
                          act.done ? "text-green-600 bg-green-100" : "text-gray-400 bg-gray-100"
                        }`}>
                          {act.done ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </div>
                        <span className={`text-sm font-semibold transition-colors ${
                          act.done ? "text-gray-500 line-through" : "text-gray-700 group-hover:text-[#72bf44]"
                        }`}>
                          {act.title}
                        </span>
                      </div>

                      {/* Action buttons based on type */}
                      <a 
                        href="#" 
                        className={`text-xs font-bold px-4 py-2 rounded-xl transition-all ${
                          act.done 
                            ? "bg-gray-100 text-gray-400 cursor-default" 
                            : "bg-[#72bf44] text-white hover:bg-[#5ea338] shadow-sm"
                        }`}
                      >
                        {act.done ? "Xem lại" : "Học ngay"}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Statistics & Achievements */}
        <div className="space-y-6">
          <div className="bg-white rounded-[30px] p-6 border border-gray-100 shadow-sm space-y-6">
            <h3 className="font-extrabold text-xl text-gray-800 border-b border-gray-50 pb-3">
              Thành Tích Của Bé 🏆
            </h3>

            <div className="space-y-4">
              <div className="flex items-center gap-4 bg-[#e8f5e1] p-4 rounded-2xl">
                <div className="bg-white w-10 h-10 rounded-full flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-5 h-5 text-[#72bf44]" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Hoàn thành</span>
                  <span className="text-sm font-extrabold text-gray-700">6 / 10 Bài học</span>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-amber-50 p-4 rounded-2xl">
                <div className="bg-white w-10 h-10 rounded-full flex items-center justify-center shadow-sm">
                  <HelpCircle className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Bài tập chưa làm</span>
                  <span className="text-sm font-extrabold text-gray-700">2 Bài tập</span>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-red-50 p-4 rounded-2xl">
                <div className="bg-white w-10 h-10 rounded-full flex items-center justify-center shadow-sm">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Bài kiểm tra sắp tới</span>
                  <span className="text-sm font-extrabold text-gray-700">1 bài test tuần</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
