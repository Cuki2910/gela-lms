import { db } from "@/server/db";
import { quizzes, questions, questionOptions, quizAttempts, quizResponses } from "@/server/db/schema/quizzes";
import { users } from "@/server/db/schema/users";
import { eq, and } from "drizzle-orm";

// Helper to seed a mock quiz if it doesn't exist
export async function getOrCreateQuiz(quizId: string) {
  try {
    // 1. Check if quiz exists
    let existingQuiz = await db.query.quizzes.findFirst({
      where: eq(quizzes.id, quizId),
    });

    if (!existingQuiz) {
      // Create a default user so foreign keys don't fail
      const mockUserId = "khang-id";
      const userExists = await db.query.users.findFirst({
        where: eq(users.id, mockUserId)
      });
      if (!userExists) {
        await db.insert(users).values({
          id: mockUserId,
          name: "Khang Nguyễn Phúc",
          email: "khangnp@gela.edu.vn",
        });
      }

      // Create GELA Quiz
      await db.insert(quizzes).values({
        id: quizId,
        title: "English Vocabulary Quiz — Lesson 2 🏆",
        description: "Bé hãy trả lời các câu hỏi trắc nghiệm dưới đây để ôn tập từ vựng Tuần 34 nhé!",
        timeLimit: 600, // 10 minutes
        maxAttempts: 2,
        passingGrade: 50.0,
        visible: true,
      });

      // Insert questions
      const q1Id = "q-1";
      const q2Id = "q-2";
      const q3Id = "q-3";

      await db.insert(questions).values([
        {
          id: q1Id,
          quizId: quizId,
          type: "multiple_choice",
          text: "Bé hãy chọn từ viết đúng cho hoạt động 'Đánh răng' hàng ngày nhé:",
          points: 4.0,
          sortOrder: 1,
          explanation: "Đánh răng trong tiếng Anh là 'Brush teeth'."
        },
        {
          id: q2Id,
          quizId: quizId,
          type: "true_false",
          text: "Câu phát biểu sau đây Đúng hay Sai: 'May I go out?' là mẫu câu xin phép cô giáo ra ngoài lớp học.",
          points: 3.0,
          sortOrder: 2,
          explanation: "'May I go out?' nghĩa là 'Con xin phép ra ngoài ạ?'"
        },
        {
          id: q3Id,
          quizId: quizId,
          type: "short_answer",
          text: "Bé hãy điền chữ cái còn thiếu để hoàn thành từ tiếng Anh nghĩa là 'Trường học': s _ c h o o l",
          points: 3.0,
          sortOrder: 3,
          explanation: "Từ viết đúng là 'school'."
        }
      ]);

      // Insert options
      await db.insert(questionOptions).values([
        // MCQ Options
        { id: "opt-1", questionId: q1Id, text: "Brush teeth 🦷", isCorrect: true, sortOrder: 1 },
        { id: "opt-2", questionId: q1Id, text: "Wash face 🧼", isCorrect: false, sortOrder: 2 },
        { id: "opt-3", questionId: q1Id, text: "Go to bed 🛌", isCorrect: false, sortOrder: 3 },
        
        // True/False Options
        { id: "opt-4", questionId: q2Id, text: "ĐÚNG 👍", isCorrect: true, sortOrder: 1 },
        { id: "opt-5", questionId: q2Id, text: "SAI 👎", isCorrect: false, sortOrder: 2 },

        // Short Answer correct spelling options
        { id: "opt-6", questionId: q3Id, text: "school", isCorrect: true, sortOrder: 1 }
      ]);

      existingQuiz = await db.query.quizzes.findFirst({
        where: eq(quizzes.id, quizId),
      });
    }

    return existingQuiz;
  } catch (error) {
    console.error("Error in getOrCreateQuiz:", error);
    return null;
  }
}

export async function getQuizDetails(quizId: string) {
  const quiz = await getOrCreateQuiz(quizId);
  if (!quiz) return null;

  const quizQuestions = await db.query.questions.findMany({
    where: eq(questions.quizId, quiz.id),
    orderBy: (questions, { asc }) => [asc(questions.sortOrder)],
  });

  const questionIds = quizQuestions.map(q => q.id);
  const options = questionIds.length > 0 ? await db.query.questionOptions.findMany({
    where: (options, { inArray }) => inArray(options.questionId, questionIds),
    orderBy: (options, { asc }) => [asc(options.sortOrder)],
  }) : [];

  return {
    ...quiz,
    questions: quizQuestions.map(q => ({
      ...q,
      options: options.filter(o => o.questionId === q.id),
    })),
  };
}

export async function getActiveAttempt(quizId: string, userId: string) {
  return await db.query.quizAttempts.findFirst({
    where: and(
      eq(quizAttempts.quizId, quizId),
      eq(quizAttempts.userId, userId),
      eq(quizAttempts.status, "in_progress")
    ),
  });
}

export async function getAttemptDetails(attemptId: string) {
  const attempt = await db.query.quizAttempts.findFirst({
    where: eq(quizAttempts.id, attemptId),
  });
  if (!attempt) return null;

  const responses = await db.query.quizResponses.findMany({
    where: eq(quizResponses.attemptId, attemptId),
  });

  return {
    ...attempt,
    responses,
  };
}
