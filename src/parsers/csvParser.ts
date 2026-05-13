import * as fs from 'fs';

export function parseCsv(filePath: string): { header: string[]; rows: string[][] } {
  const data = fs.readFileSync(filePath, 'utf-8');
  const lines = data.split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim() !== '');
  if (lines.length === 0) {
    return { header: [], rows: [] };
  }
  const header = lines[0].split(',');
  const rows = lines.slice(1).map(l => l.split(','));
  return { header, rows };
}

export default { parseCsv };
