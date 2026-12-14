'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, User, Lock, ShieldCheck } from 'lucide-react';
import Logo from '@/components/Logo';
import Panduan from '@/components/Panduan';
import { Modal, Pesan, useAksi } from '@/components/ui';
import { login, sesiAktif } from '@/lib/session';
import useSekolah from '@/lib/useSekolah';

// Mode preview: sisakan ruang untuk banner di atas
const TINGGI = process.env.NEXT_PUBLIC_IS_PREVIEW === 'true' ? 'min-h-[calc(100dvh-2.5rem)]' : 'min-h-[100dvh]';

const ISIAN = 'w-full rounded-full border border-transparent bg-stone-100 py-3.5 pl-12 text-base text-heading outline-none transition focus:border-pramuka-500 focus:bg-surface focus:ring-2 focus:ring-pramuka-200 md:text-sm';

export default function LoginPage() {
  const router = useRouter();
  const [akun, setAkun] = useState('');
  const [password, setPassword] = useState('');
  const [lihat, setLihat] = useState(false);
  const [dialog, setDialog] = useState(null);
  const { nama: sekolah, error, pemeliharaan, pesan: pesanPemeliharaan } = useSekolah();
  const { busy, pesan, jalankan } = useAksi();
  const peran = akun.includes('@') ? 'Admin' : 'Pembina';

  useEffect(() => {
    const s = sesiAktif();
    if (s) router.replace(`/${s.role}`);
  }, [router]);

  async function masuk(u, pw) {
    let role;
    const ok = await jalankan(async () => { role = await login(u, pw); });
    if (ok) router.replace(`/${role}`);
  }

  return (
    <main className={`flex ${TINGGI} justify-center bg-surface md:items-center md:bg-canvas md:p-6`}>
      <div className="flex w-full flex-col bg-surface md:min-h-[36rem] md:max-w-4xl md:flex-row md:overflow-hidden md:rounded-[2rem] md:shadow-xl">
        <div className="hidden flex-1 items-center justify-center p-8 md:flex"><Logo sekolah={sekolah} /></div>

        <div className="flex flex-1 flex-col bg-pramuka-700 md:w-[52%] md:flex-none">
          <header className="relative overflow-hidden px-7 pb-16 pt-5 text-white">
            <span className="absolute -right-10 top-14 h-28 w-28 rounded-full bg-surface/10" />
            <div className="relative flex items-center justify-between">
              <button type="button" aria-label="Kembali" onClick={() => router.push('/')} className="-ml-2 rounded-full p-2 hover:bg-surface/10"><ArrowLeft size={22} /></button>
              <button type="button" onClick={() => setDialog('panduan')} className="rounded-full px-2 py-1 text-sm font-semibold hover:bg-surface/10">Panduan</button>
            </div>
            <h1 className="relative mt-6 text-3xl font-bold">Masuk</h1>
            <p className="relative mt-2 text-sm text-white/85">Satu pintu masuk untuk pembina dan admin{sekolah ? ` ${sekolah}` : ''}.</p>
          </header>

          <section className="panel-naik -mt-8 flex-1 rounded-t-[2rem] bg-surface px-7 pb-8 pt-8">
            {pemeliharaan && <p role="status" className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">{pesanPemeliharaan}</p>}
            <Pesan pesan={pesan || (error ? { ok: false, teks: error } : null)} />
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); masuk(akun, password); }}>
              <label className="relative block">
                <span className="sr-only">Username atau email</span>
                <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                <input className={`${ISIAN} pr-5`} name="username" placeholder="Username atau email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={akun} onChange={(e) => setAkun(e.target.value)} />
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
                <input className={`${ISIAN} pr-14`} name="password" aria-label="Password" type={lihat ? 'text' : 'password'} placeholder="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={lihat} onClick={() => setLihat(!lihat)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted hover:text-heading">
                  {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted" aria-live="polite">{akun.trim() ? `Masuk sebagai ${peran}` : ''}</span>
                <button type="button" onClick={() => setDialog('lupa')} className="font-semibold text-pramuka-700">Lupa password?</button>
              </div>
              <button className="w-full rounded-full bg-heading py-3.5 text-sm font-semibold text-white shadow-lg transition active:scale-95 disabled:opacity-60" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk'}</button>
            </form>

            <div className="mt-8 flex items-center gap-3 rounded-full border border-line px-4 py-3 shadow-md shadow-stone-200">
              <span className="rounded-full bg-gold p-2 text-heading"><ShieldCheck size={18} /></span>
              <p className="text-xs leading-snug text-body"><strong>Pembina</strong> memakai username.<br /><strong>Admin</strong> memakai email.</p>
            </div>

            {process.env.NEXT_PUBLIC_IS_PREVIEW === 'true' && (
              <div className="mt-5 space-y-2 border-t border-dashed border-amber-300 pt-3">
                <p className="text-center text-xs font-semibold text-amber-700">Quick Login (Preview)</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="btn-soft !px-2 !text-xs" disabled={busy} onClick={() => masuk('admin@preview.local', 'preview123')}>Masuk sebagai Admin</button>
                  <button type="button" className="btn-soft !px-2 !text-xs" disabled={busy} onClick={() => masuk('pembina', 'preview123')}>Masuk sebagai Pembina</button>
                  <button type="button" className="btn-soft col-span-2 !px-2 !text-xs" disabled={busy} onClick={() => masuk('super@preview.local', 'preview123')}>Masuk sebagai SuperAdmin</button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
      {dialog === 'panduan' && <Panduan onClose={() => setDialog(null)} />}
      {dialog === 'lupa' && (
        <Modal title="Lupa password?" onClose={() => setDialog(null)}>
          <div className="space-y-3 text-sm text-body">
            <p><strong>Pembina:</strong> hubungi admin. Admin dapat mengatur ulang password di menu Data Pembina.</p>
            <p><strong>Admin:</strong> hubungi SuperAdmin (penyedia aplikasi) untuk mengatur ulang password.</p>
          </div>
        </Modal>
      )}
    </main>
  );
}
