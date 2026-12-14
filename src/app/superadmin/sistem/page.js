'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Judul, Field, Muat, Pesan, useData, useAksi } from '@/components/ui';
import { superadmin } from '@/lib/superadmin';

function Form({ awal, onSimpan }) {
  const [f, setF] = useState(awal);
  const { busy, pesan, jalankan } = useAksi();
  useEffect(() => setF(awal), [awal]);
  const ubah = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function simpan(e) {
    e.preventDefault();
    await jalankan(async () => {
      const maks = Number(f.maks_gagal_login);
      const menit = Number(f.menit_kunci);
      if (!Number.isInteger(maks) || maks < 3 || maks > 10) throw new Error('Batas salah login 3 sampai 10 kali.');
      if (!Number.isInteger(menit) || menit < 5 || menit > 120) throw new Error('Lama kunci 5 sampai 120 menit.');
      if (f.pemeliharaan && !String(f.pesan_pemeliharaan).trim()) throw new Error('Isi pesan pemeliharaan.');
      if (f.pemeliharaan && !awal.pemeliharaan && !window.confirm('Aktifkan mode pemeliharaan? Admin sekolah dan semua pembina tidak bisa memakai aplikasi sampai dimatikan.')) return;
      await onSimpan({ pemeliharaan: !!f.pemeliharaan, pesan_pemeliharaan: String(f.pesan_pemeliharaan).trim().slice(0, 200), maks_gagal_login: maks, menit_kunci: menit });
    }, 'Pengaturan tersimpan.');
  }

  return (
    <form className="space-y-4" onSubmit={simpan}>
      <Pesan pesan={pesan} />
      <Card title="Mode pemeliharaan">
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-pramuka-700" checked={!!f.pemeliharaan} onChange={ubah('pemeliharaan')} /> Aktifkan mode pemeliharaan</label>
        <p className="mt-2 text-xs text-muted">Saat aktif, admin sekolah dan pembina tidak bisa masuk atau mengubah data. SuperAdmin tetap bisa.</p>
        <div className="mt-3"><Field label="Pesan yang ditampilkan (maks. 200 karakter)"><textarea className="input" rows={2} maxLength={200} value={f.pesan_pemeliharaan} onChange={ubah('pesan_pemeliharaan')} /></Field></div>
      </Card>
      <Card title="Keamanan login pembina">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kunci akun setelah salah (kali)"><input className="input" type="number" min={3} max={10} value={f.maks_gagal_login} onChange={ubah('maks_gagal_login')} /></Field>
          <Field label="Lama kunci (menit)"><input className="input" type="number" min={5} max={120} value={f.menit_kunci} onChange={ubah('menit_kunci')} /></Field>
        </div>
      </Card>
      <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan pengaturan'}</button>
    </form>
  );
}

export default function Sistem() {
  const data = useData(() => superadmin.ambilSistem(), []);
  return (
    <>
      <Judul sub="Pengaturan yang hanya bisa diubah SuperAdmin.">Pengaturan Sistem</Judul>
      <Muat state={data}>{(s) => <Form awal={s} onSimpan={async (p) => { await superadmin.simpanSistem(p); await data.reload(); }} />}</Muat>
      <Card title="Pengaturan sekolah" className="mt-4">
        <p className="text-sm text-body">Nama sekolah, lokasi dan radius GPS, serta batas waktu ceklok diatur di halaman <Link href="/admin/pengaturan" className="font-semibold text-pramuka-700 underline">Pengaturan</Link>.</p>
      </Card>
    </>
  );
}
