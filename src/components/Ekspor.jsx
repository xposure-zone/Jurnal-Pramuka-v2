'use client';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { eksporExcel } from '@/lib/excel';
import { eksporPdf } from '@/lib/pdf';
import { useAksi, Pesan } from './ui';

export default function Ekspor({ nama, judul, subjudul = '', columns, rows, pdf = true }) {
  const { busy, pesan, jalankan } = useAksi();
  return (
    <>
      <button type="button" className="btn-soft" disabled={busy || !rows.length} onClick={() => jalankan(() => eksporExcel(nama, columns, rows))}>
        <FileSpreadsheet size={16} /> Excel
      </button>
      {pdf && (
        <button type="button" className="btn-soft" disabled={busy || !rows.length} onClick={() => jalankan(() => eksporPdf(nama, judul, subjudul, columns, rows))}>
          <FileText size={16} /> PDF
        </button>
      )}
      {pesan && <div className="w-full"><Pesan pesan={pesan} /></div>}
    </>
  );
}
