import React from "react";
import Image from "next/image";
import { BookOpen, Calendar, Clock, Award, Star, CheckCircle, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  // Mock data for the logged-in student (Khang Nguyễn Phúc)
  const studentName = "Khang Nguyễn Phúc";
  const grade = "Lớp 1";
  
  const courses = [
    {
      id: "english-1",
      title: "Grade 1 English",
      description: "Học Tiếng Anh giao tiếp và từ vựng cùng Giáo viên bản ngữ.",
      image: "/images/logo.png",
      progress: 60,
      totalLessons: 10,
      completedLessons: 6,
      color: "from-emerald-400 to-green-500",
      themeColor: "#72bf44"
    },
    {
      id: "maths-science-1",
      title: "Grade 1 Maths & Science",
      description: "Luyện tư duy Toán và khám phá Khoa học bằng Tiếng Anh.",
      image: "/images/logo.png",
      progress: 25,
      totalLessons: 12,
      completedLessons: 3,
      color: "from-amber-400 to-yellow-500",
      themeColor: "#ffd101"
    }
  ];

  const tasks = [
    {
      id: "task-1",
      title: "Làm bài trắc nghiệm Từ vựng tuần 35",
      course: "Grade 1 English",
      type: "Quiz",
      dueDate: "Hạn nộp: Ngày mai",
      timeLeft: "Còn 1 ngày",
      urgent: true
    },
    {
      id: "task-2",
      title: "Nộp bài tập Nghe & Nhắc lại (Audio)",
      course: "Grade 1 English",
      type: "Homework",
      dueDate: "Hạn nộp: 3 ngày nữa",
      timeLeft: "Còn 3 ngày",
      urgent: false
    }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* 1. Welcome Banner */}
      <div className="relative rounded-[30px] overflow-hidden bg-gradient-to-r from-[#72bf44]/90 to-[#5ea338] text-white p-8 md:p-12 shadow-lg">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-4 text-center md:text-left">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full text-sm font-semibold">
              <Star className="w-4 h-4 text-[#ffd101] fill-[#ffd101]" />
              <span>Chào mừng bạn đến với GELA online!</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight">
              Chào học sinh, <br />
              <span className="text-[#ffd101] font-extrabold">{studentName}</span>! 🌟
            </h1>
            <p className="text-white/80 text-lg md:text-xl max-w-xl">
              Hôm nay chúng ta tiếp tục hành trình khám phá tri thức mới nhé. Cố gắng hết mình để nhận thêm nhiều ngôi sao vàng!
            </p>
          </div>
          
          {/* Avatar box */}
          <div className="flex flex-col items-center gap-2 bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-inner">
            <div className="w-24 h-24 rounded-full bg-[#ffd101] flex items-center justify-center text-3xl font-bold text-gray-800 border-4 border-white shadow-md">
              KN
            </div>
            <div className="text-center mt-2">
              <span className="font-semibold text-lg block">{studentName}</span>
              <span className="text-xs bg-white/25 px-3 py-0.5 rounded-full font-medium">{grade}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 2. Left Column: My Courses */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <BookOpen className="text-[#72bf44] w-6 h-6" />
              Môn học của mình 📚
            </h2>
            <a href="/courses" className="text-[#72bf44] hover:text-[#5ea338] font-semibold flex items-center gap-1 text-sm transition-colors">
              Xem tất cả <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((course) => (
              <div 
                key={course.id} 
                className="bg-white rounded-[25px] border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between overflow-hidden group"
              >
                <div className="p-6 space-y-4">
                  {/* Course Header/Logo */}
                  <div className="flex justify-between items-start">
                    <div className="bg-[#e8f5e1] p-3 rounded-2xl group-hover:scale-105 transition-transform">
                      <Image 
                        src={course.image} 
                        alt={course.title} 
                        width={40} 
                        height={22}
                        className="w-auto h-auto"
                      />
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#e8f5e1] text-[#5ea338]">
                      Lớp 1
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-gray-800 group-hover:text-[#72bf44] transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm text-gray-500 line-clamp-2">
                      {course.description}
                    </p>
                  </div>

                  {/* Progress Section */}
                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between text-xs font-semibold text-gray-600">
                      <span>Bài đã học: {course.completedLessons}/{course.totalLessons}</span>
                      <span className="text-[#72bf44]">{course.progress}%</span>
                    </div>
                    <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-[#72bf44] to-[#72bf44]/70 rounded-full transition-all duration-500" 
                        style={{ width: `${course.progress}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Card Action */}
                <div className="border-t border-gray-50 bg-gray-50/50 px-6 py-4 flex justify-between items-center group-hover:bg-[#e8f5e1]/30 transition-colors">
                  <span className="text-xs text-gray-500 font-medium">Bấm vào để học tiếp</span>
                  <a 
                    href={`/courses/${course.id}`} 
                    className="p-2 rounded-full bg-white text-[#72bf44] shadow-sm group-hover:bg-[#72bf44] group-hover:text-white transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Right Column: Tasks and Calendar */}
        <div className="space-y-8">
          {/* Tasks/Checklist */}
          <div className="bg-white rounded-[25px] p-6 border border-gray-100 shadow-sm space-y-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <CheckCircle className="text-[#72bf44] w-5 h-5" />
              Bài tập tuần này 📝
            </h2>

            <div className="space-y-4">
              {tasks.map((task) => (
                <div 
                  key={task.id} 
                  className={`p-4 rounded-2xl border transition-all ${
                    task.urgent 
                      ? "bg-red-50/30 border-red-100 hover:border-red-200" 
                      : "bg-gray-50/30 border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      task.type === "Quiz" 
                        ? "bg-purple-100 text-purple-700" 
                        : "bg-blue-100 text-blue-700"
                    }`}>
                      {task.type}
                    </span>
                    <span className={`text-xs font-semibold ${task.urgent ? "text-red-500" : "text-gray-500"}`}>
                      {task.timeLeft}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-800 mt-2 text-sm line-clamp-1">
                    {task.title}
                  </h4>
                  <div className="flex justify-between items-center mt-3 text-xs text-gray-500">
                    <span>{task.course}</span>
                    <a 
                      href={task.type === "Quiz" ? "/quizzes/quiz-1" : "/assignments/assign-1"} 
                      className="text-[#72bf44] font-bold hover:underline"
                    >
                      Làm bài
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Simple encouraging award box */}
          <div className="bg-gradient-to-br from-[#ffd101] to-[#ffd101]/80 rounded-[25px] p-6 text-gray-800 shadow-sm relative overflow-hidden group">
            <div className="absolute right-[-20px] bottom-[-20px] opacity-15 group-hover:scale-110 transition-transform duration-300">
              <Award className="w-40 h-40" />
            </div>
            
            <div className="space-y-4 relative z-10">
              <div className="bg-white/30 w-12 h-12 rounded-2xl flex items-center justify-center">
                <Award className="w-6 h-6 text-gray-800" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg">Bảng Danh Dự 🏆</h3>
                <p className="text-xs text-gray-700 font-medium">
                  Khang đã tích lũy được <b>125 Ngôi sao</b> trong tuần này. Đứng Top 3 của lớp!
                </p>
              </div>
              <div className="flex gap-1.5 pt-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-5 h-5 text-white fill-white animate-bounce" style={{ animationDelay: `${s * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
