'use client';
import { useCallback, useEffect, useState } from 'react';
import { Card, Judul, Field, Empty, Pesan } from '@/components/ui';
import { db } from '@/lib/db';
import { fmtWaktu } from '@/lib/utils';
import { eksporExcel } from '@/lib/excel';

const TABEL = {
  pembina: 'Pembina', rombel: 'Rombel', siswa: 'Siswa', jadwal: 'Jadwal', libur: 'Libur', absen_pembina: 'Absen pembina',
  pertemuan: 'Pertemuan', absen_siswa: 'Absen siswa', jurnal: 'Jurnal', materi: 'Materi', komentar_materi: 'Komentar', pengaturan: 'Pengaturan',
  admin: 'Akun admin', pengaturan_sistem: 'Pengaturan sistem',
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

const PELAKU = { pembina: ' (pembina)', admin: ' (admin)', superadmin: ' (SuperAdmin)' };
const MAKS_EKSPOR = 20000;

export default function LogAktivitas({ ekspor = false }) {
  const [saring, setSaring] = useState({ tabel: '', dari: '', sampai: '' });
  const [daftar, setDaftar] = useState([]);
  const [habis, setHabis] = useState(false);
  const [muat, setMuat] = useState(true);
  const [error, setError] = useState('');
  const [mengekspor, setMengekspor] = useState(false);

  const ambil = useCallback(async (tambah, sebelum) => {
    setMuat(true); setError('');
    try {
      const baris = await db.listLog({ ...saring, sebelum, batas: HALAMAN });
      setDaftar((lama) => (tambah ? [...lama, ...baris] : baris));
      setHabis(baris.length < HALAMAN);
    } catch (e) { setError(e.message || 'Gagal memuat log'); } finally { setMuat(false); }
  }, [saring]);
  useEffect(() => { ambil(false, null); }, [ambil]);

  // Hanya SuperAdmin: seluruh log sesuai filter (maksimal MAKS_EKSPOR baris terbaru)
  async function unduh() {
    setMengekspor(true); setError('');
    try {
      const semua = [];
      let sebelum = null;
      while (semua.length < MAKS_EKSPOR) {
        const baris = await db.listLog({ ...saring, sebelum, batas: 1000 });
        semua.push(...baris);
        if (baris.length < 1000) break;
        sebelum = baris[baris.length - 1].id;
      }
      const kolom = ['waktu', 'aktor_tipe', 'aktor_nama', 'tabel', 'aksi', 'konteks', 'lama', 'baru'].map((k) => ({ key: k, label: k }));
      await eksporExcel(`log-audit-${new Date().toISOString().slice(0, 10)}`, kolom,
        semua.map((r) => ({ ...r, lama: r.lama ? JSON.stringify(r.lama) : '', baru: r.baru ? JSON.stringify(r.baru) : '' })), 'Log audit');
    } catch (e) { setError(e.message || 'Gagal mengekspor log'); } finally { setMengekspor(false); }
  }

  return (
    <>
      <Judul sub="Catatan perubahan data. Hanya bisa dibaca, tidak bisa diubah atau dihapus.">{ekspor ? 'Log Audit' : 'Log Aktivitas'}</Judul>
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
        {ekspor && <button type="button" className="btn-soft mt-3" disabled={mengekspor} onClick={unduh}>{mengekspor ? 'Menyiapkan...' : 'Ekspor Excel (sesuai filter)'}</button>}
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
                <span className="w-full text-xs text-muted sm:w-auto">{fmtWaktu(r.waktu)} • {r.aktor_nama || (r.aktor_tipe === 'sistem' ? 'Sistem' : 'Tidak diketahui')}{PELAKU[r.aktor_tipe] || ''}</span>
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
