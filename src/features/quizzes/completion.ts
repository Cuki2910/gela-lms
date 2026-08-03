export function isPassingQuizScore(score: number | null, passingGrade: number | null) {
  return (score ?? 0) >= (passingGrade ?? 50);
}
