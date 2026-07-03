"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";

interface QuizNavigationProps {
  totalQuestions: number;
  currentIdx: number;
  answeredMap: Record<string, boolean>; // Maps question ID to true if answered
  questionIds: string[];
  onSelect: (index: number) => void;
}

export default function QuizNavigation({
  totalQuestions,
  currentIdx,
  answeredMap,
  questionIds,
  onSelect,
}: QuizNavigationProps) {
  const handlePrev = () => {
    if (currentIdx > 0) {
      onSelect(currentIdx - 1);
    }
  };

  const handleNext = () => {
    if (currentIdx < totalQuestions - 1) {
      onSelect(currentIdx + 1);
    }
  };

  return (
    <div className="flex flex-col gap-4 bg-white p-6 rounded-[25px] border border-gray-100 shadow-sm w-full">
      {/* 1. Header label */}
      <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block text-center md:text-left">
        Danh sách câu hỏi
      </span>

      {/* 2. Number Grid */}
      <div className="flex flex-wrap gap-2.5 justify-center md:justify-start">
        {questionIds.map((qId, idx) => {
          const isCurrent = idx === currentIdx;
          const isAnswered = answeredMap[qId];

          return (
            <button
              key={qId}
              onClick={() => onSelect(idx)}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-sm border-2 transition-all relative ${
                isCurrent
                  ? "border-[#72bf44] bg-[#72bf44] text-white shadow-md scale-105"
                  : isAnswered
                  ? "border-green-200 bg-[#e8f5e1] text-[#5ea338]"
                  : "border-gray-100 bg-gray-50 text-gray-500 hover:border-gray-200"
              }`}
            >
              {idx + 1}
              {isAnswered && !isCurrent && (
                <div className="absolute right-1 top-1 bg-[#72bf44] text-white rounded-full p-0.5 border border-white">
                  <Check className="w-2.5 h-2.5" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Action Buttons */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={handlePrev}
          disabled={currentIdx === 0}
          className="flex-1 h-12 rounded-2xl border border-gray-100 bg-white font-bold text-sm text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft className="w-4 h-4" /> Câu trước
        </button>
        <button
          onClick={handleNext}
          disabled={currentIdx === totalQuestions - 1}
          className="flex-1 h-12 rounded-2xl border border-transparent bg-[#72bf44] hover:bg-[#5ea338] text-white font-bold text-sm flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all"
        >
          Câu tiếp <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
