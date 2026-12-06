import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

/**
 * Send a tabular report as JSON, Excel or PDF.
 * columns: [[header, widthInChars], ...]   rows: [[cell, ...], ...]
 */
export async function sendReport(res, format, { title, subtitle, columns, rows, filename }) {
  if (format === 'xlsx') {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Report');
    ws.addRow([title]).font = { bold: true, size: 14 };
    ws.addRow([subtitle]).font = { color: { argb: 'FF5B6386' } };
    ws.addRow([]);
    const header = ws.addRow(columns.map(([h]) => h));
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.eachCell((c) => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16226B' } };
    });
    rows.forEach((r) => ws.addRow(r.map((v) => (v === undefined || v === null ? '' : v))));
    columns.forEach(([, w], i) => {
      ws.getColumn(i + 1).width = w + 2;
    });
    ws.views = [{ state: 'frozen', ySplit: 4 }];
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    await wb.xlsx.write(res);
    return res.end();
  }

  if (format === 'pdf') {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 32 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
    doc.pipe(res);

    const pageW = doc.page.width - 64;
    const totalChars = columns.reduce((s, [, w]) => s + w, 0);
    const widths = columns.map(([, w]) => (w / totalChars) * pageW);
    const rowH = 18;
    const clean = (v) => String(v ?? '').replace(/₹/g, 'Rs.');

    const drawHeader = () => {
      let x = 32;
      const y = doc.y;
      doc.rect(32, y, pageW, rowH).fill('#16226B');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8);
      columns.forEach(([h], i) => {
        doc.text(clean(h), x + 4, y + 5, { width: widths[i] - 8, lineBreak: false, ellipsis: true });
        x += widths[i];
      });
      doc.y = y + rowH;
    };

    doc.fillColor('#16226B').font('Helvetica-Bold').fontSize(16).text(clean(title));
    doc.fillColor('#5B6386').font('Helvetica').fontSize(9).text(clean(subtitle));
    doc.moveDown(0.8);
    drawHeader();

    rows.forEach((r, idx) => {
      if (doc.y + rowH > doc.page.height - 40) {
        doc.addPage();
        drawHeader();
      }
      const y = doc.y;
      if (idx % 2) doc.rect(32, y, pageW, rowH).fill('#F2F5FB');
      doc.fillColor('#1A1F36').font('Helvetica').fontSize(8);
      let x = 32;
      r.forEach((v, i) => {
        doc.text(clean(v), x + 4, y + 5, { width: widths[i] - 8, lineBreak: false, ellipsis: true });
        x += widths[i];
      });
      doc.y = y + rowH;
    });
    if (!rows.length) doc.moveDown().fillColor('#5B6386').text('No records for this report.');
    doc.end();
    return undefined;
  }

  return res.json({ title, subtitle, columns: columns.map(([h]) => h), rows });
}
