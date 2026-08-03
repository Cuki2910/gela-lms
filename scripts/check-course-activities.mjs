import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [actions, page, lessonCreator, assignmentCreator] = await Promise.all([
  readFile('src/features/courses/actions.ts', 'utf8'),
  readFile('src/app/(dashboard)/courses/[courseId]/page.tsx', 'utf8'),
  readFile('src/features/lessons/components/lesson-creator.tsx', 'utf8'),
  readFile('src/features/assignments/components/assignment-creator.tsx', 'utf8'),
]);
for (const type of ['lesson', 'assignment', 'quiz', 'forum', 'attendance', 'survey', 'live_class']) {
  assert.match(actions, new RegExp(`'${type}'`));
}
assert.match(page, /LessonCreator/);
assert.match(page, /AssignmentCreator/);
assert.match(lessonCreator, /createLessonAction/);
assert.match(assignmentCreator, /createAssignmentAction/);
assert.match(actions, /requireCourseRole\(user\.id, sectionCourseId, \["teacher"\]\)/);
console.log('course activity checks passed');
