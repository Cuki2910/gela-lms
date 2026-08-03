export type ReportTable = { title: string; columns: string[]; rows: Array<Array<string | number | null>> };

import writeXlsxFile from 'write-excel-file/node';

function csvCell(value: string | number | null) {
  const text = String(value ?? '');
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function buildReportCsv(table: ReportTable) {
  return `\uFEFF${[table.columns, ...table.rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export async function buildReportXlsx(table: ReportTable) {
  const rows = [table.columns, ...table.rows].map((row, rowIndex) => row.map((value) => ({ value: value ?? '', fontWeight: rowIndex === 0 ? 'bold' as const : undefined })));
  return writeXlsxFile(rows).toBuffer();
}

export function buildReportPdf(table: ReportTable) {
  const body = [table.title, table.columns.join(' | '), ...table.rows.map((row) => row.map((value) => String(value ?? '')).join(' | '))].slice(0, 45).map((line, index) => `BT /F1 9 Tf 40 ${800 - index * 16} Td (${line.replace(/[()\\]/g, '\\$&').slice(0, 180)}) Tj ET`).join('\n');
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}
