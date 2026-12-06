'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Logo, { Tenda, Tulisan } from '@/components/Logo';
import Panduan from '@/components/Panduan';
import { sesiAktif } from '@/lib/session';
import useSekolah from '@/lib/useSekolah';

// Mode preview: sisakan ruang untuk banner di atas
const TINGGI = process.env.NEXT_PUBLIC_IS_PREVIEW === 'true' ? 'min-h-[calc(100dvh-2.5rem)]' : 'min-h-[100dvh]';

const LAMA_SPLASH = 2800;
// Splash hanya tampil sekali sejak aplikasi dibuka
let splashSelesai = false;

export default function Pembuka() {
  const router = useRouter();
  const [tahap, setTahap] = useState(() => (splashSelesai ? 'sambutan' : 'splash'));
  const [panduan, setPanduan] = useState(false);
  const { nama: sekolah, error } = useSekolah();

  const lanjut = () => {
    splashSelesai = true;
    const s = sesiAktif();
    if (s) router.replace(`/${s.role}`);
    else setTahap('sambutan');
  };

  useEffect(() => {
    if (tahap !== 'splash') {
      const s = sesiAktif();
      if (s) router.replace(`/${s.role}`);
      return undefined;
    }
    const t = setTimeout(lanjut, LAMA_SPLASH);
    return () => clearTimeout(t);
  }, [tahap]); // eslint-disable-line react-hooks/exhaustive-deps

  if (tahap === 'splash') {
    return (
      <button type="button" onClick={lanjut} aria-label="Lewati layar pembuka" className={`relative flex ${TINGGI} w-full items-center justify-center overflow-hidden bg-surface`}>
        <span className="lingkar-atas absolute -right-24 -top-24 h-60 w-60 rounded-full bg-pramuka-700 md:h-96 md:w-96" />
        <span className="lingkar-atas absolute right-20 top-24 h-8 w-8 rounded-full bg-gold md:right-48 md:top-48" />
        <span className="lingkar-bawah bulatan-bawah absolute rounded-full bg-pramuka-700 ring-[14px] ring-gold" />
        {/* Bingkai pertama: hanya tenda tepat di tengah, sama seperti layar pembuka Android.
            Setelah itu tenda naik dan tulisan muncul. */}
        <span className="tenda-naik relative block h-24 w-28">
          <Tenda />
          <span className="tulisan-muncul absolute left-1/2 top-full flex w-80 -translate-x-1/2 flex-col items-center text-center">
            <Tulisan sekolah={sekolah} />
          </span>
        </span>
      </button>
    );
  }

  return (
    <main className={`flex ${TINGGI} justify-center bg-surface md:items-center md:bg-canvas md:p-6`}>
      <div className="flex w-full flex-col overflow-hidden bg-surface md:min-h-[34rem] md:max-w-4xl md:flex-row md:rounded-[2rem] md:shadow-xl">
        <div className="flex flex-1 items-center justify-center p-8"><Logo sekolah={sekolah} /></div>
        <section className="panel-naik relative overflow-hidden rounded-t-[2rem] bg-pramuka-700 px-8 pb-10 pt-9 text-white md:flex md:w-[46%] md:flex-col md:justify-center md:rounded-none md:px-10">
          <span className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-surface/10" />
          <h1 className="text-3xl font-bold">Selamat Datang</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/85">Catat kehadiran pembina, presensi siswa per rombel, dan jurnal latihan dalam satu aplikasi.</p>
          {error && <p role="status" className="mt-3 rounded-xl bg-surface px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="mt-8 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => router.push('/login')} className="rounded-full bg-heading py-3.5 text-sm font-semibold text-white shadow-lg transition active:scale-95">Masuk</button>
            <button type="button" onClick={() => setPanduan(true)} className="rounded-full bg-surface py-3.5 text-sm font-semibold text-heading shadow-lg transition active:scale-95">Panduan</button>
          </div>
        </section>
      </div>
      {panduan && <Panduan onClose={() => setPanduan(false)} />}
    </main>
  );
}
