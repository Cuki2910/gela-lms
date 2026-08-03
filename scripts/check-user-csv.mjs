import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { previewUserCsv } from '../src/features/users/csv.ts';

const result = previewUserCsv('name,email,password,roleId\nA,a@gela.edu.vn,secret1,student\n');
assert.equal(result.rows.length, 1);
assert.equal(result.issues.length, 0);
assert.equal(previewUserCsv('name,email,password,roleId\n"A, B",a@gela.edu.vn,secret1,student\n').rows[0].name, 'A, B');
assert.equal(previewUserCsv('name,email,password,roleId\nA,a@gela.edu.vn,secret1,student\nB,a@gela.edu.vn,secret2,student').issues.length, 1);
assert.equal(previewUserCsv('name,email,password,roleId\n"A,a@gela.edu.vn,secret1,student').issues.length, 1);
const csvSource = readFileSync('src/features/users/csv.ts', 'utf8');
const actions = readFileSync('src/features/users/actions.ts', 'utf8');
assert.match(csvSource, /export async function previewUserXlsx/);
assert.match(actions, /filename\.endsWith\('\.xlsx'\) \? await previewUserXlsx/);
assert.match(actions, /await db\.transaction\(async \(transaction\)/);
assert.match(actions, /eq\(userImportBatches\.status, 'preview'\)/);
console.log('user import checks passed');
