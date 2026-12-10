// ============================================================
//  src/utils/spreadsheet.ts
//  Centralized spreadsheet and CSV utilities with CWE-1236 protection.
// ============================================================

/**
 * Sanitizes cell values to prevent CSV / Spreadsheet Formula Injection (CWE-1236).
 * Prepends a single quote (') if the string begins with =, +, -, @, tab, or carriage return.
 */
export function sanitizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  if (value instanceof Date) return `"${value.toISOString()}"`;
  if (typeof value === 'boolean' || typeof value === 'number') return `"${value}"`;

  let str = String(value).trim().replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str}"`;
}

/**
 * Converts an array of values into a sanitized CSV row string.
 */
export function toCsvRow(row: unknown[]): string {
  return row.map(sanitizeSpreadsheetCell).join(',');
}

/**
 * Combines headers and rows into a full CSV document string.
 */
export function generateCsv(headers: string[], rows: unknown[][]): string {
  const headerRow = headers.map(sanitizeSpreadsheetCell).join(',');
  const dataRows = rows.map(toCsvRow);
  return [headerRow, ...dataRows].join('\n');
}
