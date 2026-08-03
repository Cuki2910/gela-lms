import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const matrix = readFileSync("docs/plans/gela-lms-p0-evidence-matrix.md", "utf8");
const rows = matrix
  .split("\n")
  .filter((line) => /^\| (?:FR|NFR)-/.test(line))
  .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));

assert.equal(rows.length, 147, "Expected every P0 FR/NFR from the SRS.");
assert.equal(new Set(rows.map(([code]) => code)).size, rows.length, "Requirement codes must be unique.");

for (const [code, requirement, acceptance, source, evidence, status] of rows) {
  assert.match(code, /^(?:FR|NFR)-[A-Z0-9]+-\d{3}$/);
  assert.ok(requirement && acceptance && source && evidence && status, `${code} has incomplete evidence fields.`);
}

assert.doesNotMatch(matrix, /\$(?:code|evidence)/i, "Matrix contains unresolved placeholders.");