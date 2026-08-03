import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [coursesSchema, homeroomsSchema, courseActions, authorization, roleActions, rolePage, roleUi, importTemplates, coreImports, courseApi, deleteForm] = await Promise.all([
  readFile(new URL('../src/server/db/schema/courses.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/server/db/schema/homerooms.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/courses/actions.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/server/auth/authorization.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/roles/actions.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/app/(dashboard)/admin/roles/page.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/role-ui.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/app/api/import-templates/[kind]/route.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/imports/core-imports.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/app/api/v1/courses/route.ts', import.meta.url), 'utf8'),
  readFile(new URL('../src/features/courses/delete-archived-course-form.tsx', import.meta.url), 'utf8'),
]);

const weakMetadata = /academicPeriodId|subjectId|gradeLevelId|programId/;
assert.doesNotMatch(coursesSchema, weakMetadata);
assert.doesNotMatch(homeroomsSchema, weakMetadata);
assert.match(homeroomsSchema, /homerooms_campus_name_unique/);
assert.doesNotMatch(courseActions.slice(0, courseActions.indexOf('export async function addSectionAction')), weakMetadata);
assert.doesNotMatch(`${authorization}\n${roleActions}\n${rolePage}`, /['"]program['"]/);
assert.match(roleUi, /href: '\/admin\/units'/);
assert.match(roleUi, /href: '\/admin\/homerooms'/);
assert.doesNotMatch(roleUi, /\/admin\/(academic|programs)/);
assert.doesNotMatch(`${importTemplates}\n${coreImports}\n${courseApi}`, weakMetadata);
assert.match(courseActions, /requireCapability\('course\.delete', parsed\.data\.courseId\)/);
assert.match(courseActions, /course\.status !== 'archived'/);
assert.match(courseActions, /course\.permanently_deleted/);
assert.match(courseActions, /Promise\.allSettled\(orphanedStorageKeys/);
assert.match(deleteForm, /confirmationTitle !== title/);
assert.match(deleteForm, /name='confirmationTitle'/);

console.log('academic simplification and archived course deletion checks passed');
