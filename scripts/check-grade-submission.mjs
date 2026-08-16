import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [actions, queries, panel, page] = await Promise.all([
  readFile('src/features/assignments/actions.ts', 'utf8'),
  readFile('src/features/assignments/queries.ts', 'utf8'),
  readFile('src/features/assignments/components/assignment-grading-panel.tsx', 'utf8'),
  readFile('src/app/(dashboard)/assignments/[assignmentId]/page.tsx', 'utf8'),
]);

assert.match(actions, /export async function gradeSubmissionAction/);
assert.match(actions, /requireCourseRole\(actor\.id, courseId, \['teacher'\], 'grade\.write'\)/);
assert.match(actions, /submission\.status === 'draft'/, 'must guard against grading a draft submission');
assert.match(actions, /status: 'graded'/);
assert.match(actions, /logAudit\(actor\.id, 'assignment\.graded'/);
assert.match(actions, /invalidateUserLearningCache\(submission\.userId/, 'cache invalidation must target the student, not the actor');

assert.match(queries, /export async function getAssignmentSubmissionsForGrading/);

assert.match(panel, /gradeSubmissionAction/);
assert.match(panel, /name="grade"/);
assert.match(panel, /name="feedback"/);

assert.match(page, /getAssignmentSubmissionsForGrading/);
assert.match(page, /AssignmentGradingPanel/);

console.log('assignment grading checks passed');
