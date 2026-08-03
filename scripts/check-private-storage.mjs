import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';

const directory = join(process.cwd(), '.gela-storage-check');
process.env.FILE_STORAGE_DIR = directory;
const { readPrivateFile, savePrivateFile } = await import('../src/server/storage/private-storage.ts');

const key = 'storage-check.txt';
try {
  await savePrivateFile(key, new File(['GELA'], 'storage-check.txt', { type: 'text/plain' }));
  assert.equal((await readPrivateFile(key)).toString(), 'GELA');
  console.log('private storage checks passed');
} finally {
  await rm(directory, { recursive: true, force: true });
}
