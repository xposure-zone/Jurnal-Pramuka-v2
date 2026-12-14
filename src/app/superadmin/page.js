'use client';
import { useState } from 'react';
import { KeyRound, Plus, Power } from 'lucide-react';
import { Card, Judul, Field, Badge, Modal, Muat, Empty, Pesan, useData, useAksi } from '@/components/ui';
import { superadmin } from '@/lib/superadmin';
import { fmtWaktu } from '@/lib/utils';

function FormTambah({ onClose, onSelesai }) {
  const [f, setF] = useState({ nama: '', email: '', password: '' });
  const { busy, pesan, jalankan } = useAksi();
  const ubah = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function simpan(e) {
    e.preventDefault();
    if (await jalankan(() => superadmin.tambah(f))) onSelesai(`Admin ${f.nama} dibuat. Berikan email dan password sementara itu kepadanya; ia akan diminta menggantinya saat masuk.`);
  }
  return (
    <Modal title="Tambah admin" onClose={onClose}>
      <form className="space-y-3" onSubmit={simpan}>
        <Pesan pesan={pesan} />
        <Field label="Nama"><input className="input" required maxLength={100} value={f.nama} onChange={ubah('nama')} /></Field>
        <Field label="Email (dipakai untuk masuk)"><input className="input" type="email" required autoCapitalize="none" value={f.email} onChange={ubah('email')} /></Field>
        <Field label="Password sementara (min. 8 karakter)"><input className="input" type="text" required minLength={8} maxLength={72} autoComplete="off" value={f.password} onChange={ubah('password')} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Membuat...' : 'Buat akun admin'}</button>
      </form>
    </Modal>
  );
}

function FormReset({ admin, onClose, onSelesai }) {
  const [password, setPassword] = useState('');
  const { busy, pesan, jalankan } = useAksi();
  async function simpan(e) {
    e.preventDefault();
    if (await jalankan(() => superadmin.resetPassword(admin.id, password))) onSelesai(`Password ${admin.nama} diatur ulang. Ia akan diminta menggantinya saat masuk.`);
  }
  return (
    <Modal title={`Reset password: ${admin.nama}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={simpan}>
        <Pesan pesan={pesan} />
        <Field label="Password sementara baru (min. 8 karakter)"><input className="input" type="text" required minLength={8} maxLength={72} autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Atur ulang password'}</button>
      </form>
    </Modal>
  );
}

export default function AkunAdmin() {
  const daftar = useData(() => superadmin.daftarAdmin(), []);
  const [dialog, setDialog] = useState(null);
  const [info, setInfo] = useState(null);
  const { busy, pesan, jalankan } = useAksi();

  const selesai = (teks) => { setDialog(null); setInfo({ ok: true, teks }); daftar.reload(); };
  const ubahStatus = (a) => {
    if (a.aktif && !window.confirm(`Nonaktifkan ${a.nama}? Ia tidak akan bisa masuk sampai diaktifkan lagi.`)) return;
    jalankan(async () => { await superadmin.setAktif(a.id, !a.aktif); setInfo(null); await daftar.reload(); });
  };

  return (
    <>
      <Judul sub="Buat, nonaktifkan, dan atur ulang password admin sekolah.">Akun Admin</Judul>
      <Pesan pesan={info || pesan} />
      <Card title="Daftar admin" actions={<button type="button" className="btn-primary" onClick={() => setDialog({ jenis: 'tambah' })}><Plus size={16} /> Tambah admin</button>}>
        <Muat state={daftar}>
          {(rows) => (!rows.length ? <Empty teks="Belum ada akun admin" /> : (
            <ul className="divide-y divide-line">
              {rows.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                    <div className="truncate font-semibold text-heading">{a.nama}</div>
                    <div className="truncate text-xs text-muted">{a.email || 'Email tidak tersimpan'}{a.dibuat_pada ? ` • dibuat ${fmtWaktu(a.dibuat_pada)}` : ''}</div>
                  </div>
                  <Badge jenis={a.aktif ? 'ok' : 'belum'}>{a.aktif ? 'Aktif' : 'Nonaktif'}</Badge>
                  <button type="button" className="btn-soft" onClick={() => setDialog({ jenis: 'reset', admin: a })}><KeyRound size={16} /> Reset password</button>
                  <button type="button" className={a.aktif ? 'btn-danger' : 'btn-soft'} disabled={busy} onClick={() => ubahStatus(a)}><Power size={16} /> {a.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
                </li>
              ))}
            </ul>
          ))}
        </Muat>
      </Card>
      {dialog?.jenis === 'tambah' && <FormTambah onClose={() => setDialog(null)} onSelesai={selesai} />}
      {dialog?.jenis === 'reset' && <FormReset admin={dialog.admin} onClose={() => setDialog(null)} onSelesai={selesai} />}
    </>
  );
}
