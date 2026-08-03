import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const [actions, form, page] = await Promise.all([
  readFile('src/features/assignments/actions.ts', 'utf8'),
  readFile('src/features/assignments/components/submission-form.tsx', 'utf8'),
  readFile('src/app/(dashboard)/assignments/[assignmentId]/page.tsx', 'utf8'),
]);
assert.match(actions, /export async function saveAssignmentDraft/);
assert.match(actions, /status: 'draft'/);
assert.match(actions, /existingSubmission\.status !== 'draft' && !assignment\.allowResubmit/);
assert.match(form, /saveAssignmentDraft\(assignmentId, formData\)/);
assert.match(form, /Save draft/);
assert.match(page, /submission && submission\.status !== "draft"/);
assert.match(page, /initialText=\{submission\?\.textResponse/);
console.log('assignment draft checks passed');
