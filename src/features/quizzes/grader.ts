export interface Question {
  id: string;
  type: string; // 'multiple_choice' | 'true_false' | 'short_answer'
  points: number;
}

export interface QuestionOption {
  id: string;
  questionId: string;
  text: string;
  isCorrect: boolean;
}

export interface StudentResponse {
  questionId: string;
  selectedOptionIds?: string[]; // For MCQ/True-False
  textResponse?: string; // For Short Answer
}

export interface GradeResult {
  isCorrect: boolean;
  pointsEarned: number;
}

export function gradeResponse(
  question: Question,
  options: QuestionOption[],
  response: StudentResponse
): GradeResult {
  const points = question.points || 1.0;

  switch (question.type) {
    case "multiple_choice":
    case "true_false": {
      if (!response.selectedOptionIds || response.selectedOptionIds.length === 0) {
        return { isCorrect: false, pointsEarned: 0 };
      }
      
      const selectedId = response.selectedOptionIds[0];
      const correctOption = options.find((opt) => opt.isCorrect);
      
      if (correctOption && selectedId === correctOption.id) {
        return { isCorrect: true, pointsEarned: points };
      }
      return { isCorrect: false, pointsEarned: 0 };
    }

    case "short_answer": {
      if (!response.textResponse || response.textResponse.trim() === "") {
        return { isCorrect: false, pointsEarned: 0 };
      }
      
      const studentAnswer = response.textResponse.trim().toLowerCase();
      // In short answer, any option with isCorrect = true represents a correct answer spelling
      const correctOptions = options.filter((opt) => opt.isCorrect);
      
      const isMatched = correctOptions.some(
        (opt) => opt.text.trim().toLowerCase() === studentAnswer
      );

      if (isMatched) {
        return { isCorrect: true, pointsEarned: points };
      }
      return { isCorrect: false, pointsEarned: 0 };
    }

    default:
      return { isCorrect: false, pointsEarned: 0 };
  }
}
