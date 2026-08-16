"use client";

import React from "react";
import { CheckCircle2, Circle, Square, CheckSquare } from "lucide-react";

interface Option { id: string; text: string; }
interface Question { id: string; type: string; text: string; points: number; options: Option[]; }
interface QuestionRendererProps {
  question: Question;
  index: number;
  value: { selectedOptionIds?: string[]; textResponse?: string };
  onChange: (value: { selectedOptionIds?: string[]; textResponse?: string }) => void;
  locale: string;
}

export default function QuestionRenderer({ question, index, value, onChange, locale }: QuestionRendererProps) {
  const selectedOptionId = value.selectedOptionIds?.[0] || "";
  const textResponse = value.textResponse || "";
  const matchingPairs = question.options
    .map((option) => {
      const [left, right] = option.text.split("::").map((part) => part.trim());
      return left && right ? { ...option, left, right } : null;
    })
    .filter((pair): pair is Option & { left: string; right: string } => pair !== null);
  const matchingSelections = new Map<string, string>();
  for (const selection of value.selectedOptionIds ?? []) {
    const [leftId, rightId] = selection.split(":");
    if (leftId && rightId) matchingSelections.set(leftId, rightId);
  }
  const copy = locale === "en-US"
    ? { question: "Question", points: "Points", point: "point", placeholder: "Write your answer here...", hint: "Use correct English spelling.", selectAnswer: "Select an answer", essayHint: "Your teacher will grade this answer.", matchingHint: "Match each item with its answer." }
    : { question: "C\u00e2u h\u1ecfi", points: "\u0110i\u1ec3m", point: "\u0111i\u1ec3m", placeholder: "Con h\u00e3y vi\u1ebft c\u00e2u tr\u1ea3 l\u1eddi c\u1ee7a con t\u1ea1i \u0111\u00e2y nh\u00e9...", hint: "L\u01b0u \u00fd: Con vi\u1ebft \u0111\u00fang ch\u00ednh t\u1ea3 ti\u1ebfng Anh nh\u00e9!", selectAnswer: "Chọn đáp án", essayHint: "Giáo viên sẽ chấm câu trả lời này.", matchingHint: "Ghép mỗi mục với đáp án đúng." };

  return (
    <div className="bg-white p-8 rounded-[30px] border border-gray-100 shadow-sm space-y-6">
      <div className="flex justify-between items-center border-b border-gray-50 pb-4">
        <span className="text-sm font-extrabold text-gela-green bg-[#e8f5e1] px-4 py-1.5 rounded-full">{copy.question} {index + 1}</span>
        <span className="text-xs font-bold text-gray-400">{copy.points}: {question.points} {copy.point}</span>
      </div>
      <h3 className="text-lg md:text-xl font-extrabold text-gray-800 leading-relaxed">{question.text}</h3>
      {(question.type === "multiple_choice" || question.type === "true_false") && (
        <div className={`grid grid-cols-1 gap-4 pt-2 ${question.type === "true_false" ? "sm:grid-cols-2" : ""}`}>
          {question.options.map((option) => {
            const isSelected = option.id === selectedOptionId;
            return <button key={option.id} onClick={() => onChange({ selectedOptionIds: [option.id] })} className={`w-full p-5 rounded-[22px] border-2 text-left font-bold text-base flex items-center justify-between transition-all duration-200 ${isSelected ? "border-gela-green bg-[#e8f5e1] text-gela-green-dark shadow-md scale-[1.01]" : "border-gray-100 bg-gray-50/50 hover:border-gray-200 text-gray-700 hover:bg-gray-50"}`}><span>{option.text}</span><span className={`p-1 rounded-full ${isSelected ? "text-gela-green" : "text-gray-300"}`}>{isSelected ? <CheckCircle2 className="w-6 h-6 fill-white" /> : <Circle className="w-6 h-6" />}</span></button>;
          })}
        </div>
      )}
      {question.type === "multiple_select" && (
        <div className="grid grid-cols-1 gap-4 pt-2">
          {question.options.map((option) => {
            const isSelected = value.selectedOptionIds?.includes(option.id) ?? false;
            const selectedOptionIds = isSelected
              ? value.selectedOptionIds?.filter((id) => id !== option.id)
              : [...(value.selectedOptionIds ?? []), option.id];
            return <button key={option.id} onClick={() => onChange({ selectedOptionIds })} className={`w-full p-5 rounded-[22px] border-2 text-left font-bold text-base flex items-center justify-between transition-all duration-200 ${isSelected ? "border-gela-green bg-[#e8f5e1] text-gela-green-dark shadow-md scale-[1.01]" : "border-gray-100 bg-gray-50/50 hover:border-gray-200 text-gray-700 hover:bg-gray-50"}`}><span>{option.text}</span><span className={isSelected ? "text-gela-green" : "text-gray-300"}>{isSelected ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}</span></button>;
          })}
        </div>
      )}
      {question.type === "short_answer" && <div className="pt-2 space-y-2"><input type="text" value={textResponse} onChange={(event) => onChange({ textResponse: event.target.value })} placeholder={copy.placeholder} className="w-full h-14 bg-gray-50 rounded-2xl border-2 border-gray-100 px-5 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-gela-green/50 focus:border-gela-green transition-all placeholder:text-gray-400" /><p className="text-[11px] font-semibold text-gray-400 italic">* {copy.hint}</p></div>}
      {question.type === "numerical" && <div className="pt-2"><input type="number" inputMode="decimal" value={textResponse} onChange={(event) => onChange({ textResponse: event.target.value })} placeholder={copy.placeholder} className="w-full h-14 bg-gray-50 rounded-2xl border-2 border-gray-100 px-5 font-bold text-gray-700 outline-none focus:ring-2 focus:ring-gela-green/50 focus:border-gela-green transition-all placeholder:text-gray-400" /></div>}
      {question.type === "essay" && <div className="pt-2 space-y-2"><textarea value={textResponse} onChange={(event) => onChange({ textResponse: event.target.value })} placeholder={copy.placeholder} rows={7} className="w-full resize-y rounded-2xl border-2 border-gray-100 bg-gray-50 px-5 py-4 font-bold text-gray-700 outline-none transition-all placeholder:text-gray-400 focus:border-gela-green focus:ring-2 focus:ring-gela-green/50" /><p className="text-[11px] font-semibold text-gray-400 italic">* {copy.essayHint}</p></div>}
      {question.type === "matching" && <div className="space-y-3 pt-2"><p className="text-[11px] font-semibold text-gray-400 italic">* {copy.matchingHint}</p>{matchingPairs.map((pair) => <label key={pair.id} className="grid gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-4 sm:grid-cols-2 sm:items-center"><span className="font-bold text-gray-700">{pair.left}</span><select value={matchingSelections.get(pair.id) ?? ""} onChange={(event) => { const next = new Map(matchingSelections); if (event.target.value) next.set(pair.id, event.target.value); else next.delete(pair.id); onChange({ selectedOptionIds: [...next].map(([leftId, rightId]) => `${leftId}:${rightId}`) }); }} className="h-12 rounded-xl border border-gray-200 bg-white px-3 font-semibold text-gray-700 outline-none focus:border-gela-green"><option value="">{copy.selectAnswer}</option>{matchingPairs.map((choice) => <option key={choice.id} value={choice.id}>{choice.right}</option>)}</select></label>)}</div>}
    </div>
  );
}
