import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [actions, grader, renderer, attemptView, timer, quizPage, attemptPage, navigation, queries] = await Promise.all([
  readFile('src/features/quizzes/actions.ts', 'utf8'),
  readFile('src/features/quizzes/grader.ts', 'utf8'),
  readFile('src/features/quizzes/components/question-renderer.tsx', 'utf8'),
  readFile('src/features/quizzes/components/quiz-attempt-view.tsx', 'utf8'),
  readFile('src/features/quizzes/components/quiz-timer.tsx', 'utf8'),
  readFile('src/app/(dashboard)/quizzes/[quizId]/page.tsx', 'utf8'),
  readFile('src/app/(dashboard)/quizzes/[quizId]/attempt/page.tsx', 'utf8'),
  readFile('src/features/quizzes/components/quiz-navigation.tsx', 'utf8'),
  readFile('src/features/quizzes/queries.ts', 'utf8'),
]);

for (const type of ['multiple_select', 'matching', 'numerical', 'essay']) {
  assert.match(grader, new RegExp(`case "${type}"`));
  assert.match(renderer, new RegExp(`question\.type === "${type}"`));
}
assert.match(actions, /isAttemptExpired\(attempt\.startedAt, override\?\.timeLimit \?\? quiz\?\.timeLimit \?\? null\)/);
assert.match(actions, /Expired attempts cannot accept more answers, but their saved answers still need grading/);
assert.match(actions, /const expiredResult = await submitQuizAttempt\(activeAttempt\.id\)/);
assert.match(actions, /gradeQuizEssayResponse/);
assert.match(actions, /requireCourseRole\(user\.id, courseId, \["teacher"\], "quiz\.write"\)/);
assert.match(actions, /logAudit\(user\.id, "quiz\.essay_graded"/);
assert.match(actions, /setQuizSettingsAction/);
assert.match(actions, /gradingMethod: z\.enum\(\['highest', 'latest', 'average'\]\)/);
assert.match(actions, /navigationMode: z\.enum\(\['free', 'sequential'\]\)/);
assert.match(actions, /feedbackVisibility: z\.enum\(\['immediately', 'after_close', 'after_release'\]\)/);
assert.match(actions, /logAudit\(user\.id, 'quiz\.settings_updated'/);
assert.match(attemptView, /localStorage\.setItem\(draftKey/);
assert.match(attemptView, /localStorage\.removeItem\(draftKey/);
assert.match(attemptView, /setSyncStatus\(saved\.success \? "saved" : "offline"\)/);
assert.match(attemptView, /navigationMode=\{quiz\.navigationMode\}/);
assert.match(timer, /!timeoutTriggered\.current/);
assert.match(quizPage, /getQuizManualGradingQueue/);
assert.match(quizPage, /action=\{setQuizSettingsAction\}/);
assert.match(quizPage, /const canShowFeedback = quiz\.feedbackVisibility === 'immediately'/);
assert.match(quizPage, /quiz\.feedbackVisibility === 'after_close'/);
assert.match(quizPage, /quiz\.feedbackVisibility === 'after_release'/);
assert.match(attemptPage, /navigationMode: quizDetails\.navigationMode === 'sequential' \? 'sequential' : 'free'/);
assert.match(navigation, /index > currentIdx \+ 1/);
assert.match(queries, /quiz\.gradingMethod === 'highest'/);
console.log('quiz control checks passed');
