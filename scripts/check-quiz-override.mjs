import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readSource = (path) => readFile(path, 'utf8').then((source) => source.replace(/\r\n/g, '\n'));

const [overrides, actions] = await Promise.all([
  readSource('src/features/quizzes/overrides.ts'),
  readSource('src/features/quizzes/actions.ts'),
]);

assert.match(overrides, /eq\(quizOverrides\.userId, userId\)\),\n  \}\);\n  if \(individual\) return individual;\n\n  return db\.select/s);
assert.match(overrides, /innerJoin\(courseGroupMembers, eq\(quizOverrides\.groupId, courseGroupMembers\.groupId\)\)/);
assert.match(actions, /eq\(courseGroups\.id, parsed\.data\.targetId\), eq\(courseGroups\.courseId, courseId\)/);
assert.match(actions, /eq\(enrollments\.userId, parsed\.data\.targetId\), eq\(enrollments\.courseId, courseId\)/);
assert.match(actions, /await requireCourseRole\(user\.id, courseId, \['teacher'\], 'quiz\.write'\);\n  const targetExists/);
assert.match(actions, /if \(!targetExists\) return;\n  const values[\s\S]*?if \(existing\) await db\.update\(quizOverrides\)/);
assert.match(actions, /await logAudit\(user\.id, 'quiz\.override_saved'/);
assert.match(actions, /export async function startQuizAttempt[\s\S]*?const override = await getQuizOverrideForUser\(quiz\.id, user\.id\);\n    const dueDate = override\?\.dueDate \?\? quiz\.dueDate;\n    const maxAttempts = override\?\.maxAttempts \?\? quiz\.maxAttempts;/);
assert.match(actions, /export async function saveQuizResponses[\s\S]*?const override = await getQuizOverrideForUser\(attempt\.quizId, user\.id\);\n    if \(isAttemptExpired\(attempt\.startedAt, override\?\.timeLimit \?\? quiz\?\.timeLimit \?\? null\)\)/);
assert.match(actions, /export async function submitQuizAttempt[\s\S]*?const override = await getQuizOverrideForUser\(attempt\.quizId, user\.id\);\n    if \(isAttemptExpired\(attempt\.startedAt, override\?\.timeLimit \?\? quiz\?\.timeLimit \?\? null\)\)/);
console.log('quiz override checks passed');
