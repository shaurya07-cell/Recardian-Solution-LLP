export function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  // Guard against spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function toCsv(headers, rows) {
  const lines = [headers.map((h) => escapeCsvCell(h.label)).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h.key])).join(','));
  }
  return lines.join('\r\n');
}
