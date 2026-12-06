'use client';
import { useCallback, useEffect, useState } from 'react';
import { Card, Judul, Field, Empty, Pesan } from '@/components/ui';
import { db } from '@/lib/db';
import { fmtWaktu } from '@/lib/utils';

const TABEL = {
  pembina: 'Pembina', rombel: 'Rombel', siswa: 'Siswa', jadwal: 'Jadwal', libur: 'Libur', absen_pembina: 'Absen pembina',
  pertemuan: 'Pertemuan', absen_siswa: 'Absen siswa', jurnal: 'Jurnal', materi: 'Materi', komentar_materi: 'Komentar', pengaturan: 'Pengaturan',
};
const AKSI = { INSERT: ['Tambah', 'bg-[#e8f3e9] text-[#256a29]'], UPDATE: ['Ubah', 'bg-[#fdf0db] text-[#8a4c00]'], DELETE: ['Hapus', 'bg-red-100 text-red-700'] };
const HALAMAN = 50;
const nilai = (v) => (v === null || v === undefined || v === '' ? '-' : typeof v === 'object' ? JSON.stringify(v) : String(v));

// Daftar bidang yang berubah (UPDATE) atau seluruh isi baris (INSERT/DELETE)
function Rincian({ r }) {
  const sumber = r.aksi === 'DELETE' ? r.lama : r.baru;
  const kunci = Object.keys(sumber || {}).filter((k) => k !== 'id' && (r.aksi !== 'UPDATE' || nilai(r.lama?.[k]) !== nilai(r.baru?.[k])));
  if (!kunci.length) return <p className="text-xs text-muted">Tidak ada rincian.</p>;
  return (
    <dl className="space-y-1 text-xs">
      {kunci.map((k) => (
        <div key={k} className="grid grid-cols-[8rem_1fr] gap-2">
          <dt className="break-words text-muted">{k}</dt>
          <dd className="min-w-0 break-words text-body">
            {r.aksi === 'UPDATE' ? <><span className="text-muted line-through">{nilai(r.lama?.[k])}</span> → <strong>{nilai(r.baru?.[k])}</strong></> : nilai(sumber[k])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function LogAktivitas() {
  const [saring, setSaring] = useState({ tabel: '', dari: '', sampai: '' });
  const [daftar, setDaftar] = useState([]);
  const [habis, setHabis] = useState(false);
  const [muat, setMuat] = useState(true);
  const [error, setError] = useState('');

  const ambil = useCallback(async (tambah, sebelum) => {
    setMuat(true); setError('');
    try {
      const baris = await db.listLog({ ...saring, sebelum, batas: HALAMAN });
      setDaftar((lama) => (tambah ? [...lama, ...baris] : baris));
      setHabis(baris.length < HALAMAN);
    } catch (e) { setError(e.message || 'Gagal memuat log'); } finally { setMuat(false); }
  }, [saring]);
  useEffect(() => { ambil(false, null); }, [ambil]);

  return (
    <>
      <Judul sub="Catatan perubahan data. Hanya bisa dibaca, tidak bisa diubah atau dihapus.">Log Aktivitas</Judul>
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Data">
            <select className="input" value={saring.tabel} onChange={(e) => setSaring({ ...saring, tabel: e.target.value })}>
              <option value="">Semua data</option>
              {Object.entries(TABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Dari tanggal"><input type="date" className="input" value={saring.dari} onChange={(e) => setSaring({ ...saring, dari: e.target.value })} /></Field>
          <Field label="Sampai tanggal"><input type="date" className="input" value={saring.sampai} onChange={(e) => setSaring({ ...saring, sampai: e.target.value })} /></Field>
        </div>
      </Card>
      <Pesan pesan={error ? { ok: false, teks: error } : null} />
      <div className="space-y-2">
        {!daftar.length && !muat && !error && <Card><Empty teks="Belum ada aktivitas pada filter ini" /></Card>}
        {daftar.map((r) => {
          const [label, gaya] = AKSI[r.aksi];
          return (
            <details key={r.id} className="card p-3">
              <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${gaya}`}>{label}</span>
                <span className="font-semibold text-heading">{TABEL[r.tabel] || r.tabel}</span>
                <span className="min-w-0 flex-1 truncate text-body">{r.konteks}</span>
                <span className="w-full text-xs text-muted sm:w-auto">{fmtWaktu(r.waktu)} • {r.aktor_nama || (r.aktor_tipe === 'sistem' ? 'Sistem' : 'Tidak diketahui')}{r.aktor_tipe === 'pembina' ? ' (pembina)' : r.aktor_tipe === 'admin' ? ' (admin)' : ''}</span>
              </summary>
              <div className="mt-3 border-t border-line pt-3"><Rincian r={r} /></div>
            </details>
          );
        })}
      </div>
      {muat && <p className="py-4 text-center text-sm text-muted">Memuat...</p>}
      {!muat && !habis && daftar.length > 0 && (
        <button type="button" className="btn-soft mx-auto mt-3 block" onClick={() => ambil(true, daftar[daftar.length - 1].id)}>Muat lebih lama</button>
      )}
    </>
  );
}
