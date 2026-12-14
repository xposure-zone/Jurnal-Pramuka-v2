// Impor & ekspor Excel (.xlsx)
async function buatWorkbook() {
  const ExcelJS = (await import('exceljs')).default;
  return new ExcelJS.Workbook();
}
function unduh(buffer, nama) {
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// columns: [{ key, label }]
export async function eksporExcel(namaFile, columns, rows, namaSheet = 'Data') {
  const wb = await buatWorkbook();
  const ws = wb.addWorksheet(namaSheet);
  ws.columns = columns.map((c) => ({
    header: c.label, key: c.key,
    width: Math.min(60, Math.max(c.label.length + 4, ...rows.map((r) => String(r[c.key] ?? '').length + 2), 10)),
    style: c.teks ? { numFmt: '@' } : {},
  }));
  rows.forEach((r) => ws.addRow(r));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  unduh(await wb.xlsx.writeBuffer(), `${namaFile}.xlsx`);
}

// sheets: [{ nama, rows }]; kolom diambil dari gabungan kunci baris. Nilai objek ditulis sebagai JSON.
export async function eksporExcelBanyak(namaFile, sheets) {
  const wb = await buatWorkbook();
  for (const { nama, rows } of sheets) {
    const ws = wb.addWorksheet(nama.slice(0, 31));
    const kunci = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    ws.columns = kunci.map((k) => ({ header: k, key: k, width: Math.min(40, Math.max(k.length + 2, 12)) }));
    rows.forEach((r) => ws.addRow(Object.fromEntries(kunci.map((k) => [k, r[k] !== null && typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k]]))));
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  }
  unduh(await wb.xlsx.writeBuffer(), `${namaFile}.xlsx`);
}

function nilaiSel(cell) {
  let v = cell.value;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('result' in v) v = v.result;
    else if (v.richText) v = v.richText.map((t) => t.text).join('');
    else if ('text' in v) v = v.text;
  }
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v ?? '').trim();
}

// Membaca sheet pertama. Mengembalikan [{ __baris, key: nilai }]
export async function bacaExcel(file, columns) {
  if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('Gunakan file .xlsx (unduh templatenya).');
  if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran file impor maksimal 5 MB.');
  const wb = await buatWorkbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('File tidak berisi sheet.');
  const posisi = {};
  ws.getRow(1).eachCell((cell, i) => {
    const kolom = columns.find((c) => c.label.toLowerCase() === nilaiSel(cell).toLowerCase());
    if (kolom) posisi[kolom.key] = i;
  });
  const hilang = columns.filter((c) => !posisi[c.key] && !c.opsional);
  if (hilang.length) throw new Error(`Kolom tidak ditemukan: ${hilang.map((c) => c.label).join(', ')}`);
  const rows = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const data = { __baris: n };
    columns.forEach((c) => { data[c.key] = posisi[c.key] ? nilaiSel(row.getCell(posisi[c.key])) : ''; });
    if (columns.some((c) => data[c.key])) rows.push(data);
  });
  if (!rows.length) throw new Error('Tidak ada baris data untuk diimpor.');
  if (rows.length > 3000) throw new Error('Maksimal 3000 baris per impor.');
  return rows;
}
