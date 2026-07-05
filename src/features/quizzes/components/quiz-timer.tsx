"use client";

import React, { useEffect, useState } from "react";
import { Clock, AlertTriangle } from "lucide-react";

interface QuizTimerProps {
  timeLimit: number; // in seconds
  startedAt: Date;
  onTimeout: () => void;
}

export default function QuizTimer({ timeLimit, startedAt, onTimeout }: QuizTimerProps) {
  const [timeLeft, setTimeLeft] = useState<number>(timeLimit);

  useEffect(() => {
    const calculateRemaining = () => {
      const startMs = new Date(startedAt).getTime();
      const elapsedSeconds = Math.floor((Date.now() - startMs) / 1000);
      return Math.max(0, timeLimit - elapsedSeconds);
    };

    const tick = () => {
      const remaining = calculateRemaining();
      setTimeLeft(remaining);

      if (remaining <= 0) {
        onTimeout();
      }
    };

    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);

    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [timeLimit, startedAt, onTimeout]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const isUrgent = timeLeft <= 120; // 2 minutes or less

  return (
    <div 
      className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl shadow-sm border transition-all duration-300 ${
        isUrgent 
          ? "bg-red-50 border-red-200 text-red-600 animate-pulse" 
          : "bg-white border-gray-100 text-gray-700"
      }`}
    >
      {isUrgent ? (
        <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
      ) : (
        <Clock className="w-5 h-5 text-[#72bf44]" />
      )}
      <div className="flex flex-col">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">
          Thời gian làm bài
        </span>
        <span className={`text-xl font-extrabold tracking-wider mt-0.5 ${isUrgent ? "text-red-600" : "text-gray-800"}`}>
          {formatTime(timeLeft)}
        </span>
      </div>
    </div>
  );
}
