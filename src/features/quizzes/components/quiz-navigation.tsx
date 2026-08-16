"use client";

import React from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

interface QuizNavigationProps {
  totalQuestions: number;
  currentIdx: number;
  answeredMap: Record<string, boolean>;
  questionIds: string[];
  onSelect: (index: number) => void;
  navigationMode: 'free' | 'sequential';
  locale: string;
}

export default function QuizNavigation({ totalQuestions, currentIdx, answeredMap, questionIds, onSelect, navigationMode, locale }: QuizNavigationProps) {
  const copy = locale === "en-US"
    ? { list: "Question list", previous: "Previous", next: "Next" }
    : { list: "Danh s\u00e1ch c\u00e2u h\u1ecfi", previous: "C\u00e2u tr\u01b0\u1edbc", next: "C\u00e2u ti\u1ebfp" };

  return (
    <div className="flex flex-col gap-4 bg-white p-6 rounded-[25px] border border-gray-100 shadow-sm w-full">
      <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block text-center md:text-left">{copy.list}</span>
      <div className="flex flex-wrap gap-2.5 justify-center md:justify-start">
        {questionIds.map((questionId, index) => {
          const isCurrent = index === currentIdx;
          const isAnswered = answeredMap[questionId];
          const isLocked = navigationMode === 'sequential' && index > currentIdx + 1;
          return (
            <button key={questionId} onClick={() => onSelect(index)} disabled={isLocked} className={`w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-sm border-2 transition-all relative ${isCurrent ? "border-gela-green bg-gela-green text-white shadow-md scale-105" : isAnswered ? "border-green-200 bg-[#e8f5e1] text-gela-green-dark" : "border-gray-100 bg-gray-50 text-gray-500 hover:border-gray-200"} disabled:cursor-not-allowed disabled:opacity-40`}>
              {index + 1}
              {isAnswered && !isCurrent && <div className="absolute right-1 top-1 bg-gela-green text-white rounded-full p-0.5 border border-white"><Check className="w-2.5 h-2.5" /></div>}
            </button>
          );
        })}
      </div>
      <div className="flex gap-3 pt-2">
        <button onClick={() => currentIdx > 0 && onSelect(currentIdx - 1)} disabled={currentIdx === 0} className="flex-1 h-12 rounded-2xl border border-gray-100 bg-white font-bold text-sm text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed transition-all"><ChevronLeft className="w-4 h-4" /> {copy.previous}</button>
        <button onClick={() => currentIdx < totalQuestions - 1 && onSelect(currentIdx + 1)} disabled={currentIdx === totalQuestions - 1} className="flex-1 h-12 rounded-2xl border border-transparent bg-gela-green hover:bg-gela-green-dark text-white font-bold text-sm flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all">{copy.next} <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
