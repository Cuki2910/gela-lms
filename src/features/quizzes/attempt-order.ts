type Option = { id: string };
type Question = { id: string; options: Option[] };

function hash(value: string) {
  let result = 2_166_136_261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16_777_619);
  return result >>> 0;
}

function stableShuffle<T extends { id: string }>(items: T[], seed: string) {
  return [...items].sort((left, right) => {
    const difference = hash(`${seed}:${left.id}`) - hash(`${seed}:${right.id}`);
    return difference || left.id.localeCompare(right.id);
  });
}

export function getQuizAttemptQuestions<T extends Question>(
  questions: T[],
  attemptId: string,
  randomQuestionCount: number | null,
  shuffleOptions: boolean | null,
) {
  const selected = randomQuestionCount && randomQuestionCount > 0
    ? stableShuffle(questions, `${attemptId}:questions`).slice(0, randomQuestionCount)
    : questions;

  return selected.map((question) => ({
    ...question,
    options: shuffleOptions ? stableShuffle(question.options, `${attemptId}:${question.id}:options`) : question.options,
  }));
}
