import { z } from 'zod';
import { readSheet } from 'read-excel-file/node';

const schema = z.object({ name: z.string().trim().min(1), email: z.string().trim().email().transform((value) => value.toLowerCase()), password: z.string().min(6), roleId: z.enum(['admin', 'manager', 'teacher', 'student', 'parent']).default('student') });
export type UserImportRow = z.output<typeof schema>;
export const userImportRowsSchema = z.array(schema).min(1).max(1_000);

function parseCsv(input: string) {
  const quote = String.fromCharCode(34); const rows: string[][] = [[]]; let cell = ''; let quoted = false;
  for (let index = 0; index < input.length; index += 1) { const char = input[index]; if (char === quote) { if (quoted && input[index + 1] === quote) { cell += quote; index += 1; } else quoted = !quoted; } else if (char === ',' && !quoted) { rows.at(-1)?.push(cell); cell = ''; } else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && input[index + 1] === '\n') index += 1; rows.at(-1)?.push(cell); rows.push([]); cell = ''; } else cell += char; }
  if (quoted) throw new Error('Unclosed quoted field');
  rows.at(-1)?.push(cell); return rows.filter((row) => row.some((value) => value.trim()));
}

function previewUserRows(parsedRows: string[][]) {
  const [header = [], ...data] = parsedRows; const columns = header.map((value) => value.trim().toLowerCase()); const required = ['name', 'email', 'password', 'roleid'];
  if (required.some((column) => !columns.includes(column))) return { rows: [] as UserImportRow[], issues: [{ row: 1, message: 'Missing required headers' }] };
  if (data.length > 1_000) return { rows: [] as UserImportRow[], issues: [{ row: 1, message: 'Maximum 1000 rows per import' }] };
  const seen = new Set<string>(); const rows: UserImportRow[] = []; const issues: Array<{ row: number; message: string }> = [];
  data.forEach((cells, index) => { const value = Object.fromEntries(columns.map((column, cellIndex) => [column, cells[cellIndex]?.trim() ?? ''])); const parsed = schema.safeParse({ name: value.name, email: value.email, password: value.password, roleId: value.roleid || 'student' }); if (!parsed.success) issues.push({ row: index + 2, message: parsed.error.issues.map((issue) => issue.message).join('; ') }); else if (seen.has(parsed.data.email)) issues.push({ row: index + 2, message: 'Duplicate email' }); else { seen.add(parsed.data.email); rows.push(parsed.data); } });
  return { rows, issues };
}

export function previewUserCsv(csv: string) {
  try { return previewUserRows(parseCsv(csv.replace(/^\uFEFF/, ''))); } catch { return { rows: [] as UserImportRow[], issues: [{ row: 1, message: 'Invalid CSV quoting' }] }; }
}

export async function previewUserXlsx(file: File) {
  try {
    const rows = await readSheet(Buffer.from(await file.arrayBuffer()));
    return previewUserRows(rows.map((row) => row.map((cell) => String(cell ?? ''))));
  } catch {
    return { rows: [] as UserImportRow[], issues: [{ row: 1, message: 'Invalid XLSX file' }] };
  }
}
