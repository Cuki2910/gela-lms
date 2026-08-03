import assert from 'node:assert/strict';
import { getQuizAttemptQuestions } from '../src/features/quizzes/attempt-order.ts';

const questions = [
  { id: 'question-a', options: [{ id: 'a-1' }, { id: 'a-2' }] },
  { id: 'question-b', options: [{ id: 'b-1' }, { id: 'b-2' }] },
  { id: 'question-c', options: [{ id: 'c-1' }, { id: 'c-2' }] },
];

const first = getQuizAttemptQuestions(questions, 'attempt-1', 2, true);
const repeated = getQuizAttemptQuestions(questions, 'attempt-1', 2, true);
assert.equal(first.length, 2);
assert.deepEqual(first, repeated);
assert.equal(new Set(first.map((question) => question.id)).size, 2);
assert.deepEqual(getQuizAttemptQuestions(questions, 'attempt-1', 0, false), questions);
console.log('quiz attempt order checks passed');
