import fs from 'node:fs';
import path from 'node:path';
const roots = ['src'];
const extensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json', '.md', '.sql', '.css', '.html']);
const mojibake = /\uFFFD|Ã|Â|áº|á»|Ä|Æ/;
const brokenWord = /[A-Za-zÀ-ỹ]\?[A-Za-zÀ-ỹ]|\?[A-Za-zÀ-ỹ]\?/;
const failures = [];
function scan(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) { scan(file); continue; }
    if (!extensions.has(path.extname(entry.name))) continue;
    const text = fs.readFileSync(file).toString('utf8');
    if (text.includes('\uFFFD')) failures.push(`${file}: invalid UTF-8 or replacement character`);
    text.split(/\r?\n/).forEach((line, index) => {
      if (mojibake.test(line)) failures.push(`${file}:${index + 1}: mojibake`);
      const scrubbed = line.replace(/https?:\/\/\S+/g, '').replace(/["'`]\/[^"'`]*\?[^"'`]*["'`]/g, '').replace(/\?\?|\?\.|\?:|\?token=/g, '');
      if (brokenWord.test(scrubbed)) failures.push(`${file}:${index + 1}: question mark inside word`);
    });
  }
}
for (const root of roots) scan(root);
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('VIETNAMESE ENCODING CHECK PASS');