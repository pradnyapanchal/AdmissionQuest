'use client';

export type ExportFormat = 'csv' | 'excel' | 'json' | 'pdf';

function flattenValue(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v) || typeof v === 'object') {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRows(
  rows: Record<string, any>[],
  baseFilename: string,
  format: ExportFormat,
  title?: string
) {
  if (!rows || rows.length === 0) {
    alert('No data available to export.');
    return;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const safeBase = `${baseFilename}_${stamp}`;
  const colSet = new Set<string>();
  for (const r of rows) {
    Object.keys(r || {}).forEach((k) => colSet.add(k));
  }
  const cols = Array.from(colSet);

  if (format === 'json') {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json;charset=utf-8;' });
    downloadBlob(blob, `${safeBase}.json`);
    return;
  }

  if (format === 'csv') {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const header = cols.map(esc).join(',');
    const body = rows.map((r) => cols.map((c) => esc(flattenValue(r?.[c]))).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + header + '\r\n' + body], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `${safeBase}.csv`);
    return;
  }

  if (format === 'excel') {
    const escHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const ths = cols.map((c) => `<th style="background:#0f172a;color:#fff;font-weight:bold;padding:6px;">${escHtml(c)}</th>`).join('');
    const trs = rows
      .map(
        (r) =>
          `<tr>${cols
            .map((c) => `<td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(flattenValue(r?.[c]))}</td>`)
            .join('')}</tr>`
      )
      .join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`;
    const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    downloadBlob(blob, `${safeBase}.xls`);
    return;
  }

  if (format === 'pdf') {
    const escHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const ths = cols.map((c) => `<th>${escHtml(c)}</th>`).join('');
    const trs = rows
      .map(
        (r) =>
          `<tr>${cols.map((c) => `<td>${escHtml(flattenValue(r?.[c]))}</td>`).join('')}</tr>`
      )
      .join('');
    const win = window.open('', '_blank', 'width=1100,height=750');
    if (!win) {
      alert('Please allow pop-ups to generate PDF.');
      return;
    }
    win.document.write(`<!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${escHtml(title || safeBase)}</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            body { font-family: Arial, sans-serif; font-size: 10px; color: #0f172a; }
            h1 { font-size: 15px; margin: 0 0 4px; }
            p { font-size: 10px; color: #475569; margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; }
            th { background: #0f172a; color: #fff; text-align: left; padding: 5px 6px; font-size: 9px; text-transform: uppercase; }
            td { border: 1px solid #cbd5e1; padding: 4px 6px; word-break: break-word; max-width: 220px; }
            tr:nth-child(even) td { background: #f8fafc; }
          </style>
        </head>
        <body>
          <h1>AdmissionQuest &mdash; ${escHtml(title || baseFilename)}</h1>
          <p>Exported ${rows.length} records on ${new Date().toLocaleString('en-IN')}</p>
          <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
          <script>window.onload = function(){ window.print(); };</script>
        </body>
      </html>`);
    win.document.close();
  }
}
