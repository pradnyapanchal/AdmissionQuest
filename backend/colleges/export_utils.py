"""Shared lead export utilities supporting CSV, Excel (.xlsx), PDF, and JSON."""
import csv
import io
import json
from typing import Iterable, Sequence
from django.http import HttpResponse


def sanitize_cell(value) -> str:
    s = '' if value is None else str(value)
    if s and s[0] in ('=', '+', '-', '@', '\t', '\r'):
        return "'" + s
    return s


def build_simple_pdf(title: str, headers: Sequence[str], rows: Iterable[Sequence[str]]) -> bytes:
    """Build a valid, zero-dependency multi-page PDF 1.4 document with tabular lead rows."""
    def _esc(text: str) -> str:
        safe = ''.join(ch if 32 <= ord(ch) <= 126 else ' ' for ch in (text or ''))
        return safe.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')

    lines = [title, ' | '.join(str(h) for h in headers), '-' * 96]
    for r in rows:
        line = ' | '.join(str(c or '')[:26] for c in r)
        lines.append(line[:115])

    lines_per_page = 46
    pages = [lines[i:i + lines_per_page] for i in range(0, max(1, len(lines)), lines_per_page)]

    objects: list[bytes] = []
    # 1: Catalog, 2: Pages, 3: Font
    objects.append(b'1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n')
    page_obj_nums = []
    content_obj_nums = []
    next_id = 4
    for _ in pages:
        page_obj_nums.append(next_id)
        content_obj_nums.append(next_id + 1)
        next_id += 2

    kids_str = ' '.join(f'{n} 0 R' for n in page_obj_nums)
    objects.append(f'2 0 obj << /Type /Pages /Kids [{kids_str}] /Count {len(pages)} >> endobj\n'.encode('ascii'))
    objects.append(b'3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n')

    for idx, page_lines in enumerate(pages):
        p_num = page_obj_nums[idx]
        c_num = content_obj_nums[idx]
        stream_cmds = ['BT', '/F1 8 Tf', '36 756 Td', '14 TL']
        for l_idx, line in enumerate(page_lines):
            if l_idx == 0 and idx == 0:
                stream_cmds.append(f'/F1 11 Tf ({_esc(line)}) Tj T* /F1 8 Tf')
            else:
                stream_cmds.append(f'({_esc(line)}) Tj T*')
        stream_cmds.append('ET')
        stream_bytes = '\n'.join(stream_cmds).encode('latin-1', errors='replace')
        objects.append(
            f'{p_num} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {c_num} 0 R >> endobj\n'.encode('ascii')
        )
        objects.append(
            f'{c_num} 0 obj << /Length {len(stream_bytes)} >>\nstream\n'.encode('ascii') + stream_bytes + b'\nendstream\nendobj\n'
        )

    out = bytearray(b'%PDF-1.4\n')
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode('ascii'))
    for off in offsets[1:]:
        out.extend(f'{off:010d} 00000 n \n'.encode('ascii'))
    out.extend(f'trailer << /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n'.encode('ascii'))
    return bytes(out)


def export_rows_response(
    fmt: str,
    filename_base: str,
    title: str,
    headers: Sequence[str],
    row_tuples: list[Sequence[str]],
    json_records: list[dict],
) -> HttpResponse:
    """Return an HttpResponse in csv, xlsx, pdf, or json format."""
    fmt_clean = (fmt or 'csv').strip().lower()
    if fmt_clean == 'json':
        resp = HttpResponse(
            json.dumps({'title': title, 'count': len(json_records), 'results': json_records}, indent=2, default=str),
            content_type='application/json; charset=utf-8',
        )
        resp['Content-Disposition'] = f'attachment; filename="{filename_base}.json"'
        return resp

    if fmt_clean in ('xlsx', 'excel'):
        import openpyxl
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Leads'
        ws.append([str(h) for h in headers])
        for row in row_tuples:
            ws.append([sanitize_cell(c) for c in row])
        buf = io.BytesIO()
        wb.save(buf)
        resp = HttpResponse(
            buf.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        resp['Content-Disposition'] = f'attachment; filename="{filename_base}.xlsx"'
        return resp

    if fmt_clean == 'pdf':
        pdf_bytes = build_simple_pdf(title, headers, row_tuples)
        resp = HttpResponse(pdf_bytes, content_type='application/pdf')
        resp['Content-Disposition'] = f'attachment; filename="{filename_base}.pdf"'
        return resp

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(headers)
    for row in row_tuples:
        writer.writerow([sanitize_cell(c) for c in row])
    resp = HttpResponse(output.getvalue(), content_type='text/csv; charset=utf-8')
    resp['Content-Disposition'] = f'attachment; filename="{filename_base}.csv"'
    return resp
