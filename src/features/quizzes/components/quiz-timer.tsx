"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";

interface QuizTimerProps {
  timeLimit: number;
  startedAt: Date;
  onTimeout: () => void;
  locale: string;
}

export default function QuizTimer({ timeLimit, startedAt, onTimeout, locale }: QuizTimerProps) {
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const timeoutTriggered = useRef(false);

  useEffect(() => {
    const tick = () => {
      const elapsedSeconds = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
      const remaining = Math.max(0, timeLimit - elapsedSeconds);
      setTimeLeft(remaining);
      if (remaining <= 0 && !timeoutTriggered.current) {
        timeoutTriggered.current = true;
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

  const isUrgent = timeLeft <= 120;
  const label = locale === "en-US" ? "Time remaining" : "Th\u1eddi gian l\u00e0m b\u00e0i";
  const formattedTime = `${Math.floor(timeLeft / 60).toString().padStart(2, "0")}:${(timeLeft % 60).toString().padStart(2, "0")}`;

  return (
    <div className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl shadow-sm border transition-all duration-300 ${isUrgent ? "bg-red-50 border-red-200 text-red-600 animate-pulse" : "bg-white border-gray-100 text-gray-700"}`}>
      {isUrgent ? <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" /> : <Clock className="w-5 h-5 text-gela-green" />}
      <div className="flex flex-col">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">{label}</span>
        <span className={`text-xl font-extrabold tracking-wider mt-0.5 ${isUrgent ? "text-red-600" : "text-gray-800"}`}>{formattedTime}</span>
      </div>
    </div>
  );
}