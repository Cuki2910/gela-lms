"use client";

import React, { useState } from "react";
import { Star, ChevronDown, ChevronUp } from "lucide-react";

interface GradedItem {
  id: string;
  name: string;
  type: string;
  score: number;
  maxScore: number;
  percentage: number;
  feedback: string;
}

interface CourseGradeSummary {
  courseId: string;
  courseTitle: string;
  finalPercentage: number;
  letterGrade: string;
  stars: number;
  performanceMessage: string;
  themeColor: string;
  items: GradedItem[];
}

interface GradeSummaryCardProps {
  summaries: CourseGradeSummary[];
  locale: string;
}

export default function GradeSummaryCard({ summaries, locale }: GradeSummaryCardProps) {
  const isEnglish = locale.startsWith('en');
  const copy = isEnglish ? 'Learning gradebook' : 'Bảng điểm học tập của bé';
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);

  const toggleExpand = (courseId: string) => {
    setExpandedCourse(expandedCourse === courseId ? null : courseId);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {summaries.map((summary) => {
        const isExpanded = expandedCourse === summary.courseId;
        const finalPercentageRound = summary.finalPercentage.toFixed(0);

        return (
          <div 
            key={summary.courseId}
            className="bg-white rounded-[35px] border border-gray-100 shadow-md hover:shadow-lg overflow-hidden transition-all duration-300"
          >
            {/* Header / Summary row */}
            <div className="p-8 flex flex-col md:flex-row items-center justify-between gap-6 bg-gradient-to-br from-white to-gray-50/30">
              
              {/* Left column: Course Title and Stars */}
              <div className="space-y-3 text-center md:text-left flex-1">
                <span className="text-xs font-bold text-gela-green uppercase tracking-wider block">{copy}
                </span>
                <h3 className="text-2xl font-extrabold text-gray-800 leading-tight">
                  {summary.courseTitle}
                </h3>
                
                {/* Visual Stars */}
                <div className="flex justify-center md:justify-start gap-1">
                  {[1, 2, 3].map((star) => (
                    <Star
                      key={star}
                      className={`w-7 h-7 ${
                        star <= summary.stars
                          ? "text-gela-gold fill-gela-gold animate-pulse"
                          : "text-gray-200"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-sm font-semibold text-gray-600 italic">
                  {summary.performanceMessage}
                </p>
              </div>

              {/* Middle column: Circular percentage indicator */}
              <div className="flex items-center gap-4 bg-white px-6 py-4 rounded-3xl border border-gray-50 shadow-inner">
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      className="text-gray-100"
                      strokeWidth="8"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      className="text-gela-green"
                      strokeWidth="8"
                      strokeDasharray={2 * Math.PI * 34}
                      strokeDashoffset={2 * Math.PI * 34 * (1 - summary.finalPercentage / 100)}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <span className="absolute text-xl font-black text-gray-800">
                    {finalPercentageRound}%
                  </span>
                </div>

                <div className="text-left">
                  <span className="text-[10px] font-bold text-gray-400 block uppercase tracking-wider">
                    Điểm trung bình
                  </span>
                  <span className="text-lg font-black text-gray-800">
                    Hạng {summary.letterGrade} 🏆
                  </span>
                </div>
              </div>

              {/* Right column: Action Details expand */}
              <div>
                <button
                  onClick={() => toggleExpand(summary.courseId)}
                  className="flex items-center gap-1 bg-[#e8f5e1] hover:bg-[#ccebba] text-gela-green-dark text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
                >
                  {isExpanded ? (
                    <>Ẩn chi tiết <ChevronUp className="w-4 h-4" /></>
                  ) : (
                    <>Xem chi tiết <ChevronDown className="w-4 h-4" /></>
                  )}
                </button>
              </div>
            </div>

            {/* Expandable items table */}
            {isExpanded && (
              <div className="border-t border-gray-100 bg-gray-50/30 px-6 py-6 md:px-8 space-y-4">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  Chi tiết điểm từng bài làm:
                </h4>

                <div className="space-y-4">
                  {summary.items.map((item) => (
                    <div 
                      key={item.id}
                      className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all hover:border-gray-200"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            item.type.includes("Trắc nghiệm")
                              ? "bg-purple-50 text-purple-700 border border-purple-100"
                              : "bg-blue-50 text-blue-700 border border-blue-100"
                          }`}>
                            {item.type}
                          </span>
                          <span className="font-extrabold text-sm text-gray-800">
                            {item.name}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-gray-500 italic">
                          Nhận xét: {item.feedback}
                        </p>
                      </div>

                      {/* Item Score display */}
                      <div className="flex items-center gap-4 shrink-0 bg-gray-50/50 px-4 py-2.5 rounded-xl border border-gray-100">
                        <div className="text-right">
                          <span className="text-[10px] font-bold text-gray-400 block uppercase">
                            Điểm của bé
                          </span>
                          <span className="text-base font-black text-gray-700">
                            {item.score} / {item.maxScore}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-gela-green">
                          ({item.percentage.toFixed(0)}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
