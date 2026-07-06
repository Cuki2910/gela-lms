"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeActivity } from "../actions";
import { CheckCircle, ArrowLeft } from "lucide-react";
import VocabularyFlashcards from "./vocabulary-flashcards";

interface Activity {
  id: string;
  title: string;
  description: string;
}

interface Lesson {
  id: string;
  activityId: string;
  contentHtml: string | null;
  videoUrl: string | null;
  videoDuration: number | null;
  estimatedTime: number | null;
}

interface LessonViewerProps {
  lesson: Lesson;
  activity: Activity;
  initialCompleted: boolean;
}

export default function LessonViewer({
  lesson,
  activity,
  initialCompleted,
}: LessonViewerProps) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [isPending, startTransition] = useTransition();
  const isFlashcardLesson = activity.id === "act-eng-2" || activity.title.toLowerCase().includes("flashcard");

  const handleComplete = () => {
    startTransition(async () => {
      const res = await completeActivity(activity.id);
      if (res.success) {
        setCompleted(true);
      } else {
        alert(res.error || "Không thể lưu tiến trình");
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* 1. Header Navigation */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="p-3 bg-white hover:bg-gray-100 text-gray-600 rounded-2xl border border-gray-100 shadow-sm transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <span className="text-xs font-bold text-[#72bf44] uppercase tracking-wider">Bài học hàng tuần</span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 leading-none mt-1">
            {activity.title} 🎥
          </h1>
        </div>
      </div>

      {/* 2. Main Content Card */}
      <div className="bg-white rounded-[35px] border border-gray-100 shadow-lg overflow-hidden space-y-6 p-6 md:p-8">
        
        {/* Video Player */}
        {lesson.videoUrl && (
          <div className="relative aspect-video rounded-3xl overflow-hidden shadow-inner bg-gray-900 border-4 border-gray-50">
            <iframe
              src={lesson.videoUrl}
              title={activity.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-none"
            ></iframe>
          </div>
        )}

        {/* Lesson Description & Details */}
        <div className="space-y-4 pt-2">
          <h2 className="text-xl font-bold text-gray-800">
            {activity.description}
          </h2>
          
          {/* HTML Content (Vocabulary/Notes) */}
          {isFlashcardLesson ? (
            <VocabularyFlashcards />
          ) : lesson.contentHtml ? (
            <div 
              className="bg-gray-50/50 rounded-3xl p-6 border border-gray-100 leading-relaxed text-gray-700"
              dangerouslySetInnerHTML={{ __html: lesson.contentHtml }}
            />
          ) : null}
        </div>

        {/* Completion Panel */}
        <div className="border-t border-gray-100 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-full ${completed ? "bg-[#e8f5e1] text-[#5ea338]" : "bg-gray-100 text-gray-400"}`}>
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <span className="text-sm font-extrabold text-gray-700 block">
                Trạng thái bài học
              </span>
              <span className="text-xs text-gray-500 font-medium">
                {completed ? "Con đã hoàn thành bài học này! 🌟" : "Hãy xem hết bài giảng và nhấp nút hoàn thành nhé!"}
              </span>
            </div>
          </div>

          <button
            onClick={handleComplete}
            disabled={completed || isPending}
            className={`w-full sm:w-auto h-14 px-8 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md transition-all ${
              completed
                ? "bg-gray-100 text-gray-400 cursor-default shadow-none border border-gray-200"
                : "bg-[#72bf44] hover:bg-[#5ea338] text-white hover:shadow-lg hover:-translate-y-0.5"
            }`}
          >
            {completed ? (
              <>Đã hoàn thành! 🎉</>
            ) : isPending ? (
              <>Đang lưu tiến độ...</>
            ) : (
              <>Hoàn thành bài học! 🌟</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
