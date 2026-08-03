import assert from 'node:assert/strict';
import { gradeResponse } from '../src/features/quizzes/grader.ts';

const options = [
  { id: 'a', questionId: 'q', text: '1', isCorrect: true },
  { id: 'b', questionId: 'q', text: '2', isCorrect: true },
  { id: 'c', questionId: 'q', text: '3', isCorrect: false },
];

assert.deepEqual(gradeResponse({ id: 'q', type: 'multiple_select', points: 2 }, options, { questionId: 'q', selectedOptionIds: ['a', 'b'] }), { isCorrect: true, pointsEarned: 2 });
assert.deepEqual(gradeResponse({ id: 'q', type: 'multiple_select', points: 2 }, options, { questionId: 'q', selectedOptionIds: ['a'] }), { isCorrect: false, pointsEarned: 0 });
assert.deepEqual(gradeResponse({ id: 'q', type: 'matching', points: 2 }, [{ id: 'left-1', questionId: 'q', text: 'One::M?t', isCorrect: true }], { questionId: 'q', selectedOptionIds: ['left-1:left-1'] }), { isCorrect: true, pointsEarned: 2 });
assert.deepEqual(gradeResponse({ id: 'q', type: 'numerical', points: 2 }, options, { questionId: 'q', textResponse: '2' }), { isCorrect: true, pointsEarned: 2 });
assert.deepEqual(gradeResponse({ id: 'q', type: 'essay', points: 2 }, options, { questionId: 'q', textResponse: 'A response' }), { isCorrect: null, pointsEarned: 0 });
console.log('quiz grader checks passed');
