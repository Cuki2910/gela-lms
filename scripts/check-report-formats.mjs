import assert from 'node:assert/strict';
import { buildReportCsv, buildReportPdf, buildReportXlsx } from '../src/features/dashboard/report-formats.ts';

const table = { title: 'Report', columns: ['Name', 'Value'], rows: [['=formula', 1]] };
assert.match(buildReportCsv(table), /'=formula/);
assert.match(buildReportPdf(table).toString('latin1'), /^%PDF-1.4/);
assert.ok((await buildReportXlsx(table)).length > 100);
console.log('report format checks passed');
