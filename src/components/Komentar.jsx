'use client';
import { useState } from 'react';
import { fmtWaktu } from '@/lib/utils';
import { Badge, Pesan, useAksi, Empty } from './ui';

// komentar: [{ id, parent_id, isi, penulis, dari_admin, bisaHapus, dibuat_pada }]
export default function Komentar({ komentar, zona, onKirim, onHapus }) {
  const [isi, setIsi] = useState('');
  const [balas, setBalas] = useState(null);
  const { busy, pesan, jalankan } = useAksi();
  const urut = [...komentar].sort((a, b) => a.dibuat_pada.localeCompare(b.dibuat_pada));

  async function kirim(e) {
    e.preventDefault();
    if (!isi.trim()) return;
    if (await jalankan(() => onKirim(isi.trim(), balas?.id || null))) { setIsi(''); setBalas(null); }
  }
  const butir = (k, anak) => (
    <div key={k.id} className={`rounded-xl border border-line bg-surface p-3 ${anak ? 'ml-6' : ''}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <strong className="text-heading">{k.penulis || 'Pengguna'}</strong>
        {k.dari_admin && <Badge>Admin</Badge>}
        <span>{fmtWaktu(k.dibuat_pada, zona)}</span>
      </div>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{k.isi}</p>
      <div className="mt-1 flex gap-3 text-xs font-semibold">
        {!anak && <button type="button" className="text-pramuka-700" onClick={() => setBalas(k)}>Balas</button>}
        {k.bisaHapus && (
          <button type="button" className="text-red-600" disabled={busy} onClick={() => window.confirm('Hapus komentar ini?') && jalankan(() => onHapus(k.id))}>Hapus</button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Komentar ({komentar.length})</h3>
      {!komentar.length && <Empty teks="Belum ada komentar" />}
      {urut.filter((k) => !k.parent_id).map((k) => (
        <div key={k.id} className="space-y-2">
          {butir(k, false)}
          {urut.filter((a) => a.parent_id === k.id).map((a) => butir(a, true))}
        </div>
      ))}
      <Pesan pesan={pesan} />
      {balas && (
        <div className="text-xs text-body">Membalas {balas.penulis} <button type="button" className="font-semibold text-red-600" onClick={() => setBalas(null)}>Batal</button></div>
      )}
      <form onSubmit={kirim} className="flex gap-2">
        <input className="input" maxLength={2000} placeholder="Tulis komentar..." value={isi} onChange={(e) => setIsi(e.target.value)} />
        <button className="btn-primary" disabled={busy || !isi.trim()}>Kirim</button>
      </form>
    </div>
  );
}
