import React from "react";
import { getQuizDetails, getActiveAttempt, getAttemptDetails } from "@/features/quizzes/queries";
import QuizAttemptView from "@/features/quizzes/components/quiz-attempt-view";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";

export default async function QuizAttemptPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const user = await requireUser();

  // 1. Fetch active attempt
  const activeAttempt = await getActiveAttempt(quizId, user.id);
  if (!activeAttempt) {
    redirect(`/quizzes/${quizId}`);
  }

  // 2. Fetch quiz questions and choices
  const quizDetails = await getQuizDetails(quizId);
  if (!quizDetails) {
    redirect("/courses");
  }

  // 3. Fetch current attempt responses
  const attemptDetails = await getAttemptDetails(activeAttempt.id, user.id);
  
  // Format responses map: questionId -> { selectedOptionIds, textResponse }
  const initialResponses: Record<string, { selectedOptionIds?: string[]; textResponse?: string }> = {};
  if (attemptDetails && attemptDetails.responses) {
    attemptDetails.responses.forEach((resp) => {
      initialResponses[resp.questionId] = {
        selectedOptionIds: resp.selectedOptionIds ? resp.selectedOptionIds.split(",") : [],
        textResponse: resp.textResponse || "",
      };
    });
  }

  return (
    <QuizAttemptView
      quiz={{
        id: quizDetails.id,
        title: quizDetails.title,
        timeLimit: quizDetails.timeLimit || 600,
        questions: quizDetails.questions.map((q) => ({
          id: q.id,
          type: q.type,
          text: q.text,
          points: Number(q.points) || 1.0,
          options: q.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
          })),
        })),
      }}
      attemptId={activeAttempt.id}
      startedAt={activeAttempt.startedAt}
      initialResponses={initialResponses}
    />
  );
}
