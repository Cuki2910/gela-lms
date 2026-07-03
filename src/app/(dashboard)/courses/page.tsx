import React from "react";
import Image from "next/image";
import { BookOpen, GraduationCap, ChevronRight, Star, Bookmark } from "lucide-react";

export default function CoursesPage() {
  const courses = [
    {
      id: "english-1",
      title: "Grade 1 English",
      description: "Học Tiếng Anh giao tiếp sinh động cùng Giáo viên bản ngữ.",
      image: "/images/logo.png",
      category: "Tiếng Anh tích hợp",
      progress: 60,
      totalLessons: 10,
      teacher: "Teacher John & Ms. Hoa"
    },
    {
      id: "maths-science-1",
      title: "Grade 1 Maths & Science",
      description: "Học môn Toán và môn Khoa học hoàn toàn bằng Tiếng Anh.",
      image: "/images/logo.png",
      category: "Toán & Khoa học",
      progress: 25,
      totalLessons: 12,
      teacher: "Teacher Sarah & Ms. Lan"
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2">
            <GraduationCap className="text-[#72bf44] w-8 h-8" />
            Lớp Học Của Bé 📚
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Chọn một môn học bên dưới để bắt đầu học tập và làm bài tập nhé!
          </p>
        </div>
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {courses.map((course) => (
          <div 
            key={course.id}
            className="bg-white rounded-[30px] border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 group"
          >
            {/* Cover Section */}
            <div className="relative h-44 bg-gradient-to-br from-[#e8f5e1] to-[#ccebba] flex items-center justify-center p-6">
              <div className="bg-white p-4 rounded-3xl shadow-md group-hover:scale-105 transition-transform duration-300">
                <Image 
                  src={course.image} 
                  alt={course.title} 
                  width={90} 
                  height={48} 
                  className="w-auto h-auto"
                />
              </div>
              <span className="absolute top-4 right-4 bg-white/80 backdrop-blur-md text-[#5ea338] text-xs font-bold px-3 py-1 rounded-full">
                {course.category}
              </span>
            </div>

            {/* Course Info */}
            <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="text-xl font-extrabold text-gray-800 group-hover:text-[#72bf44] transition-colors leading-tight">
                  {course.title}
                </h3>
                <p className="text-xs font-semibold text-[#72bf44]">
                  Giáo viên: {course.teacher}
                </p>
                <p className="text-sm text-gray-500 line-clamp-2 pt-1">
                  {course.description}
                </p>
              </div>

              {/* Progress Section */}
              <div className="space-y-2 pt-4">
                <div className="flex justify-between text-xs font-bold text-gray-600">
                  <span>Tiến độ học tập:</span>
                  <span className="text-[#72bf44]">{course.progress}%</span>
                </div>
                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#72bf44] rounded-full transition-all duration-500" 
                    style={{ width: `${course.progress}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Course Action */}
            <div className="px-6 py-4 border-t border-gray-50 bg-gray-50/50 flex justify-between items-center group-hover:bg-[#e8f5e1]/20 transition-colors">
              <div className="flex items-center gap-1 text-xs text-gray-500 font-bold">
                <BookOpen className="w-4 h-4 text-[#72bf44]" />
                <span>{course.totalLessons} bài học</span>
              </div>
              <a 
                href={`/courses/${course.id}`}
                className="inline-flex items-center gap-1 bg-[#72bf44] hover:bg-[#5ea338] text-white text-sm font-bold px-5 py-2.5 rounded-2xl shadow-sm transition-all"
              >
                Vào học <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
