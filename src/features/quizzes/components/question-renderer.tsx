"use client";

import React from "react";
import { Check, CheckCircle2, Circle } from "lucide-react";

interface Option {
  id: string;
  text: string;
}

interface Question {
  id: string;
  type: string; // 'multiple_choice' | 'true_false' | 'short_answer'
  text: string;
  points: number;
  options: Option[];
}

interface QuestionRendererProps {
  question: Question;
  index: number;
  value: { selectedOptionIds?: string[]; textResponse?: string };
  onChange: (value: { selectedOptionIds?: string[]; textResponse?: string }) => void;
}

export default function QuestionRenderer({
  question,
  index,
  value,
  onChange,
}: QuestionRendererProps) {
  const selectedOptionId = value.selectedOptionIds?.[0] || "";
  const textResponse = value.textResponse || "";

  const handleOptionSelect = (optionId: string) => {
    onChange({ selectedOptionIds: [optionId] });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ textResponse: e.target.value });
  };

  return (
    <div className="bg-white p-8 rounded-[30px] border border-gray-100 shadow-sm space-y-6">
      {/* 1. Header with Question Number and Score */}
      <div className="flex justify-between items-center border-b border-gray-50 pb-4">
        <span className="text-sm font-extrabold text-[#72bf44] bg-[#e8f5e1] px-4 py-1.5 rounded-full">
          Câu hỏi số {index + 1}
        </span>
        <span className="text-xs font-bold text-gray-400">
          Điểm: {question.points} điểm
        </span>
      </div>

      {/* 2. Question Text */}
      <h3 className="text-lg md:text-xl font-extrabold text-gray-800 leading-relaxed">
        {question.text}
      </h3>

      {/* 3. Answers Rendering */}
      {question.type === "multiple_choice" && (
        <div className="grid grid-cols-1 gap-4 pt-2">
          {question.options.map((opt) => {
            const isSelected = opt.id === selectedOptionId;
            return (
              <button
                key={opt.id}
                onClick={() => handleOptionSelect(opt.id)}
                className={`w-full p-5 rounded-[22px] border-2 text-left font-bold text-base flex items-center justify-between transition-all duration-200 ${
                  isSelected
                    ? "border-[#72bf44] bg-[#e8f5e1] text-[#5ea338] shadow-md scale-[1.01]"
                    : "border-gray-100 bg-gray-50/50 hover:border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span>{opt.text}</span>
                <div className={`p-1 rounded-full ${isSelected ? "text-[#72bf44]" : "text-gray-300"}`}>
                  {isSelected ? (
                    <CheckCircle2 className="w-6 h-6 fill-white" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {question.type === "true_false" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {question.options.map((opt) => {
            const isSelected = opt.id === selectedOptionId;
            const isTrueOption = opt.text.includes("ĐÚNG");
            
            return (
              <button
                key={opt.id}
                onClick={() => handleOptionSelect(opt.id)}
                className={`p-6 rounded-[25px] border-2 text-center font-extrabold text-lg flex flex-col items-center gap-3 transition-all duration-200 ${
                  isSelected
                    ? isTrueOption 
                      ? "border-[#72bf44] bg-green-50 text-[#5ea338] shadow-md scale-102"
                      : "border-red-400 bg-red-50 text-red-600 shadow-md scale-102"
                    : "border-gray-100 bg-gray-50/50 hover:border-gray-200 text-gray-700"
                }`}
              >
                <span className="text-2xl mb-1">{isTrueOption ? "👍" : "👎"}</span>
                <span>{opt.text}</span>
              </button>
            );
          })}
        </div>
      )}

      {question.type === "short_answer" && (
        <div className="pt-2 space-y-2">
          <input
            type="text"
            value={textResponse}
            onChange={handleTextChange}
            placeholder="Con hãy viết câu trả lời của con tại đây nhé... ✏️"
            className="w-full h-14 bg-gray-50 rounded-2xl border-2 border-gray-100 px-5 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-[#72bf44]/50 focus:border-[#72bf44] transition-all placeholder:text-gray-400"
          />
          <p className="text-[11px] font-semibold text-gray-400 italic">
            * Lưu ý: Con viết đúng chính tả tiếng Anh nhé!
          </p>
        </div>
      )}
    </div>
  );
}
