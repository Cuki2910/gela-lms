export interface Question {
  id: string;
  type: string;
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
  selectedOptionIds?: string[];
  textResponse?: string;
}

export interface GradeResult {
  isCorrect: boolean | null;
  pointsEarned: number;
}

function exactOptionMatch(options: QuestionOption[], selectedOptionIds?: string[]) {
  const selected = new Set(selectedOptionIds ?? []);
  const correct = options.filter((option) => option.isCorrect).map((option) => option.id);
  return selected.size === correct.length && correct.every((id) => selected.has(id));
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
      const correctOption = options.find((option) => option.isCorrect);
      const isCorrect = correctOption?.id === response.selectedOptionIds[0];
      return { isCorrect, pointsEarned: isCorrect ? points : 0 };
    }

    case "multiple_select": {
      const isCorrect = exactOptionMatch(options, response.selectedOptionIds);
      return { isCorrect, pointsEarned: isCorrect ? points : 0 };
    }

    case "matching": {
      const pairs = options.filter((option) => option.isCorrect);
      const selectedByLeft = new Map<string, string>();
      for (const selection of response.selectedOptionIds ?? []) {
        const [leftId, rightId] = selection.split(":");
        if (leftId && rightId) selectedByLeft.set(leftId, rightId);
      }
      const isCorrect = pairs.length > 0 && pairs.every((pair) => selectedByLeft.get(pair.id) === pair.id);
      return { isCorrect, pointsEarned: isCorrect ? points : 0 };
    }

    case "short_answer": {
      const answer = response.textResponse?.trim().toLowerCase();
      if (!answer) return { isCorrect: false, pointsEarned: 0 };
      const isCorrect = options
        .filter((option) => option.isCorrect)
        .some((option) => option.text.trim().toLowerCase() === answer);
      return { isCorrect, pointsEarned: isCorrect ? points : 0 };
    }

    case "numerical": {
      const answerText = response.textResponse?.trim();
      if (!answerText) return { isCorrect: false, pointsEarned: 0 };
      const answer = Number(answerText);
      if (!Number.isFinite(answer)) return { isCorrect: false, pointsEarned: 0 };
      const isCorrect = options
        .filter((option) => option.isCorrect)
        .some((option) => Math.abs(Number(option.text.trim()) - answer) < Number.EPSILON);
      return { isCorrect, pointsEarned: isCorrect ? points : 0 };
    }

    case "essay":
      return { isCorrect: null, pointsEarned: 0 };

    default:
      return { isCorrect: false, pointsEarned: 0 };
  }
}
