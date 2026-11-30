'use client';
import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { bacaExcel, eksporExcel } from '@/lib/excel';
import { Modal, Pesan, useAksi, Table } from './ui';

// validasi(rows) -> [{ ...row, __error: '' , __data }]; simpan(data[]) menyimpan baris yang valid
export default function ImportModal({ judul, namaTemplate, columns, contoh, catatan, validasi, simpan, onDone }) {
  const [buka, setBuka] = useState(false);
  const [hasil, setHasil] = useState(null);
  const { busy, pesan, setPesan, jalankan } = useAksi();
  const valid = hasil?.filter((r) => !r.__error) || [];
  const salah = hasil?.filter((r) => r.__error) || [];
  const tutup = () => { setBuka(false); setHasil(null); setPesan(null); };

  async function pilih(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setHasil(null);
    await jalankan(async () => setHasil(await validasi(await bacaExcel(file, columns))));
  }
  async function proses() {
    const ok = await jalankan(async () => {
      try { await simpan(valid.map((r) => r.__data)); } finally { await onDone(); }
    }, `${valid.length} baris berhasil diimpor.`);
    if (ok) setHasil(null);
  }

  return (
    <>
      <button type="button" className="btn-soft" onClick={() => setBuka(true)}><Upload size={16} /> Impor</button>
      {buka && (
        <Modal title={judul} onClose={tutup}>
          <Pesan pesan={pesan} />
          <p className="mb-3 text-sm text-body">{catatan}</p>
          <button type="button" className="btn-soft mb-3" onClick={() => jalankan(() => eksporExcel(namaTemplate, columns.map((c) => ({ ...c, teks: true })), contoh, 'Template'))}>
            <Download size={16} /> Unduh template
          </button>
          <input type="file" accept=".xlsx" onChange={pilih} disabled={busy} className="input mb-3" />
          {hasil && (
            <>
              <p className="mb-2 text-sm font-semibold">{valid.length} baris valid, {salah.length} bermasalah</p>
              {salah.length > 0 && (
                <Table columns={[{ key: '__baris', label: 'Baris' }, { key: '__error', label: 'Masalah' }]} rows={salah.map((r) => ({ ...r, id: r.__baris }))} />
              )}
              {valid.length > 0 && (
                <>
                  <p className="mb-1 mt-3 text-xs text-muted">Pratinjau (maksimal 5 baris)</p>
                  <Table columns={columns.map((c) => ({ key: c.key, label: c.label, render: (r) => (c.rahasia ? '••••' : r[c.key] || '-') }))} rows={valid.slice(0, 5).map((r) => ({ ...r, id: r.__baris }))} />
                </>
              )}
              <button type="button" className="btn-primary mt-3 w-full" disabled={busy || !valid.length} onClick={proses}>
                {busy ? 'Memproses...' : `Impor ${valid.length} baris`}
              </button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
