"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { startQuizAttempt } from "@/features/quizzes/actions";

type StartQuizButtonProps = {
  quizId: string;
  label: string;
  pendingLabel: string;
  errorMessage: string;
};

export default function StartQuizButton({ quizId, label, pendingLabel, errorMessage }: StartQuizButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleStart = () => {
    startTransition(async () => {
      const res = await startQuizAttempt(quizId);
      if (res.success && res.attemptId) {
        router.push(`/quizzes/${quizId}/attempt`);
      } else {
        alert(res.error || errorMessage);
      }
    });
  };

  return (
    <div className="pt-2">
      <button
        onClick={handleStart}
        disabled={isPending}
        className="w-full h-14 bg-[#72bf44] hover:bg-[#5ea338] text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {isPending ? pendingLabel : label}
      </button>
    </div>
  );
}
