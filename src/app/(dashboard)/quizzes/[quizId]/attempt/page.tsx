import React from "react";
import { getQuizDetails, getActiveAttempt, getAttemptDetails } from "@/features/quizzes/queries";
import QuizAttemptView from "@/features/quizzes/components/quiz-attempt-view";
import { requireUser } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { requireActivityAccess } from '@/features/courses/access';
import { getQuizAttemptQuestions } from '@/features/quizzes/attempt-order';
import { getQuizOverrideForUser } from '@/features/quizzes/overrides';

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
  if (quizDetails.activity) await requireActivityAccess(user.id, quizDetails.activity.id);

  // 3. Fetch current attempt responses
  const attemptDetails = await getAttemptDetails(activeAttempt.id, user.id);
  const override = await getQuizOverrideForUser(quizDetails.id, user.id);
  const attemptQuestions = getQuizAttemptQuestions(quizDetails.questions, activeAttempt.id, quizDetails.randomQuestionCount, quizDetails.shuffleOptions);
  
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
        timeLimit: override?.timeLimit ?? quizDetails.timeLimit,
        navigationMode: quizDetails.navigationMode === 'sequential' ? 'sequential' : 'free',
        questions: attemptQuestions.map((q) => ({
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
      locale={user.locale}
    />
  );
}
