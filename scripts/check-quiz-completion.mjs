import assert from 'node:assert/strict';
import { isPassingQuizScore } from '../src/features/quizzes/completion.ts';

assert.equal(isPassingQuizScore(50, 50), true);
assert.equal(isPassingQuizScore(49.99, 50), false);
assert.equal(isPassingQuizScore(null, null), false);
console.log('quiz completion checks passed');
