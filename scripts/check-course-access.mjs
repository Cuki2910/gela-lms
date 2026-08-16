import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const actions = readFileSync('src/features/courses/actions.ts', 'utf8');
const queries = readFileSync('src/features/courses/queries.ts', 'utf8');
const availability = readFileSync('src/features/courses/availability.ts', 'utf8');
const schema = readFileSync('src/server/db/schema/courses.ts', 'utf8');

assert.match(schema, /'draft', 'published', 'hidden', 'archived'/);
assert.match(queries, /course\.status === 'published'/);
assert.match(queries, /allSections\.filter\(\(section\) => section\.visible\)/);
assert.match(actions, /course\.section_reordered/);
assert.match(actions, /copySectionAction/);
assert.match(actions, /groupIdsBySource/);
assert.match(availability, /availableFrom/);
assert.match(availability, /profileField/);
assert.match(availability, /prerequisiteActivityId/);
assert.match(queries, /isActivityAvailable\(activity, userId, new Date\(\), availabilityProfile\)/);

console.log('course access checks passed');
