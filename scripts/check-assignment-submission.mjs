import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { allowsSubmissionContent } from '../src/features/assignments/file-validation.ts';

assert.equal(allowsSubmissionContent('file', '', 1), true);
assert.equal(allowsSubmissionContent('file', 'note', 1), false);
assert.equal(allowsSubmissionContent('text', 'answer', 0), true);
assert.equal(allowsSubmissionContent('text', 'answer', 1), false);
assert.equal(allowsSubmissionContent('both', '', 1), true);
assert.equal(allowsSubmissionContent('both', '', 0), false);

const [actions, form, page] = await Promise.all([
  readFile('src/features/assignments/actions.ts', 'utf8'),
  readFile('src/features/assignments/components/submission-form.tsx', 'utf8'),
  readFile('src/app/(dashboard)/assignments/[assignmentId]/page.tsx', 'utf8'),
]);
assert.match(actions, /allowsSubmissionContent\(assignment\.submissionType/);
assert.match(actions, /MAX_MOCK_FILES/);
assert.match(actions, /allowsFileType/);
assert.match(form, /submissionType === 'file'/);
assert.match(form, /submissionType === 'text'/);
assert.match(page, /submissionType=\{/);
console.log('assignment submission checks passed');
