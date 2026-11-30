'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import usePembina from '@/components/usePembina';
import { Muat, Card, Judul, Field, Pesan, useAksi } from '@/components/ui';
import { pembinaApi } from '@/lib/pembinaApi';
import { logout } from '@/lib/session';

export default function Profil() {
  const router = useRouter();
  const state = usePembina();
  const [f, setF] = useState({ lama: '', baru: '', ulang: '' });
  const { busy, pesan, jalankan } = useAksi();
  const kirim = (e) => {
    e.preventDefault();
    jalankan(async () => {
      if (f.baru !== f.ulang) throw new Error('Konfirmasi password tidak sama.');
      await pembinaApi('pembina_ganti_password', { p_lama: f.lama, p_baru: f.baru });
      setF({ lama: '', baru: '', ulang: '' });
    }, 'Password berhasil diganti.');
  };
  return (
    <Muat state={state}>
      {(d) => (
        <>
          <Judul>Profil</Judul>
          <Card title={d.profil.nama}>
            <p className="text-sm text-body">Username: {d.profil.username}</p>
            <p className="text-sm text-body">No. HP: {d.profil.no_hp || '-'}</p>
          </Card>
          <Card title="Ganti password">
            <form onSubmit={kirim} className="space-y-3">
              {[['lama', 'Password lama'], ['baru', 'Password baru (minimal 8 karakter)'], ['ulang', 'Ulangi password baru']].map(([k, label]) => (
                <Field key={k} label={label}><input type="password" className="input" required minLength={k === 'lama' ? undefined : 8} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
              ))}
              <Pesan pesan={pesan} />
              <button className="btn-primary w-full" disabled={busy}>Simpan password</button>
            </form>
          </Card>
          <button type="button" className="btn-danger w-full" onClick={async () => { await logout(); router.replace('/login'); }}><LogOut size={16} /> Keluar</button>
        </>
      )}
    </Muat>
  );
}
