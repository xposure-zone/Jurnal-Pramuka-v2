'use client';
import { useState } from 'react';
import { Download, FileSpreadsheet, FileJson } from 'lucide-react';
import { Card, Judul, Pesan, useAksi } from '@/components/ui';
import { db } from '@/lib/db';
import { eksporExcelBanyak } from '@/lib/excel';

// Tabel yang dicadangkan. Hash password pembina tidak pernah ikut (tidak bisa dibaca lewat API).
const TABEL = ['admin', 'pembina', 'rombel', 'siswa', 'jadwal', 'libur', 'absen_pembina', 'pertemuan', 'absen_siswa', 'jurnal', 'materi', 'komentar_materi', 'pengaturan', 'pengaturan_sistem'];
const MAKS_LOG = 50000;

async function kumpulkan(setLangkah) {
  const hasil = {};
  for (const t of TABEL) {
    setLangkah(`Mengambil ${t}...`);
    hasil[t] = await db.list(t);
  }
  setLangkah('Mengambil log audit...');
  const log = [];
  let sebelum = null;
  while (log.length < MAKS_LOG) {
    const baris = await db.listLog({ sebelum, batas: 1000 });
    log.push(...baris);
    if (baris.length < 1000) break;
    sebelum = baris[baris.length - 1].id;
  }
  hasil.audit_log = log;
  return hasil;
}

function unduhBerkas(isi, nama, tipe) {
  const url = URL.createObjectURL(new Blob([isi], { type: tipe }));
  const a = document.createElement('a');
  a.href = url; a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Backup() {
  const { busy, pesan, jalankan } = useAksi();
  const [langkah, setLangkah] = useState('');
  const tgl = new Date().toISOString().slice(0, 10);

  const unduhExcel = () => jalankan(async () => {
    const data = await kumpulkan(setLangkah);
    setLangkah('Menyusun Excel...');
    await eksporExcelBanyak(`backup-jurnal-pembina-${tgl}`, Object.entries(data).map(([nama, rows]) => ({ nama, rows })));
    setLangkah('');
  }, 'Backup Excel diunduh.');
  const unduhJson = () => jalankan(async () => {
    const data = await kumpulkan(setLangkah);
    unduhBerkas(JSON.stringify({ dibuat: new Date().toISOString(), data }, null, 2), `backup-jurnal-pembina-${tgl}.json`, 'application/json');
    setLangkah('');
  }, 'Backup JSON diunduh.');

  return (
    <>
      <Judul sub="Unduh seluruh data sebagai salinan cadangan.">Backup &amp; Ekspor</Judul>
      <Pesan pesan={pesan} />
      <Card title="Unduh seluruh data">
        <p className="mb-3 text-sm text-body">Berisi akun admin, pembina, rombel, siswa, jadwal, libur, absensi, jurnal, materi, komentar, pengaturan, dan log audit (maksimal {MAKS_LOG.toLocaleString('id-ID')} baris terbaru).</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={busy} onClick={unduhExcel}><FileSpreadsheet size={16} /> Unduh Excel</button>
          <button type="button" className="btn-soft" disabled={busy} onClick={unduhJson}><FileJson size={16} /> Unduh JSON</button>
        </div>
        {busy && <p className="mt-3 text-xs text-muted" aria-live="polite"><Download size={12} className="mr-1 inline" />{langkah || 'Menyiapkan...'}</p>}
      </Card>
      <Card title="Yang perlu diingat">
        <ul className="list-disc space-y-1 pl-5 text-sm text-body">
          <li>File materi (PDF, Word, gambar) <strong>tidak ikut</strong> terunduh; salinannya ada di Supabase Storage dan perlu dicadangkan terpisah.</li>
          <li>Password pembina tidak ikut terunduh. Hanya hash-nya yang tersimpan di database dan tidak bisa dibaca lewat aplikasi.</li>
          <li>Berkas ini berisi data pribadi siswa dan pembina. Simpan di tempat aman dan jangan dibagikan sembarangan.</li>
          <li>Backup otomatis harian tetap berasal dari Supabase Pro; unduhan ini pelengkap, bukan pengganti.</li>
        </ul>
      </Card>
    </>
  );
}
