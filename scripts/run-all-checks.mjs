import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const scripts = readdirSync('scripts')
  .filter((name) => name.startsWith('check-') && name.endsWith('.mjs'))
  .filter((name) => name !== 'check-vietnamese-encoding.mjs')
  .sort();

let failed = 0;
for (const name of scripts) {
  process.stdout.write(`-> ${name}\n`);
  const result = spawnSync(process.execPath, ['--experimental-strip-types', `scripts/${name}`], { stdio: 'inherit' });
  if (result.status !== 0) {
    failed += 1;
    process.stdout.write(`   FAILED: ${name}\n`);
  }
}

if (failed > 0) {
  console.error(`\n${failed}/${scripts.length} P0 check scripts failed.`);
  process.exit(1);
}
console.log(`\nAll ${scripts.length} P0 check scripts passed.`);
