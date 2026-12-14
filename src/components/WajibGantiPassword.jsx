'use client';
import { useEffect, useState } from 'react';
import { Modal, Pesan, Field, useAksi } from './ui';
import { IS_PREVIEW } from '@/lib/config';
import { getSupabase, cek } from '@/lib/supabase';

// Admin yang akunnya dibuat/di-reset SuperAdmin harus mengganti password sementara saat masuk.
export default function WajibGantiPassword() {
  const [perlu, setPerlu] = useState(false);
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');
  const { busy, pesan, jalankan } = useAksi();

  useEffect(() => {
    if (IS_PREVIEW) return;
    getSupabase().auth.getUser().then(({ data }) => setPerlu(!!data?.user?.user_metadata?.wajib_ganti_password)).catch(() => {});
  }, []);
  if (!perlu) return null;

  async function simpan(e) {
    e.preventDefault();
    const ok = await jalankan(async () => {
      if (baru.length < 8 || baru.length > 72) throw new Error('Password 8 sampai 72 karakter.');
      if (baru !== ulang) throw new Error('Ulangi password dengan sama persis.');
      cek(await getSupabase().auth.updateUser({ password: baru, data: { wajib_ganti_password: false } }));
    });
    if (ok) setPerlu(false);
  }

  return (
    <Modal title="Ganti password sementara" onClose={() => {}}>
      <form className="space-y-3" onSubmit={simpan}>
        <p className="text-sm text-body">Password Anda dibuat atau diatur ulang oleh SuperAdmin. Buat password baru yang hanya Anda yang tahu.</p>
        <Pesan pesan={pesan} />
        <Field label="Password baru"><input className="input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={baru} onChange={(e) => setBaru(e.target.value)} /></Field>
        <Field label="Ulangi password baru"><input className="input" type="password" autoComplete="new-password" required value={ulang} onChange={(e) => setUlang(e.target.value)} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan password'}</button>
      </form>
    </Modal>
  );
}
