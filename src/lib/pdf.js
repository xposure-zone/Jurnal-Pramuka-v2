export async function eksporPdf(namaFile, judul, subjudul, columns, rows) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait' });
  doc.setFontSize(14);
  doc.text(judul, 14, 15);
  doc.setFontSize(10);
  doc.text(subjudul, 14, 22);
  autoTable(doc, {
    startY: 27,
    head: [columns.map((c) => c.label)],
    body: rows.map((r) => columns.map((c) => String(r[c.key] ?? ''))),
    styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: [122, 74, 33] },
  });
  doc.save(`${namaFile}.pdf`);
}
