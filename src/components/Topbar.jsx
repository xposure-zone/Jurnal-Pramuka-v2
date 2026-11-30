'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Settings, Search } from 'lucide-react';
import { muatNotifikasi } from '@/lib/notifikasi';
import { sapaan } from '@/lib/utils';
import Avatar from './Avatar';

function CariMenu({ menu }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const hasil = q.trim() ? menu.filter((m) => m.label.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const buka = (href) => { setQ(''); document.activeElement?.blur(); router.push(href); };
  return (
    <form className="relative w-full md:max-w-xs" onSubmit={(e) => { e.preventDefault(); if (hasil[0]) buka(hasil[0].href); }}>
      <input aria-label="Cari menu" className="w-full rounded-full bg-white py-2 pl-4 pr-10 text-base text-heading shadow-sm outline-none focus:ring-2 focus:ring-gold md:text-sm" placeholder="Cari menu..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} />
      <Search size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
      {q.trim() && (
        <ul className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl bg-white py-1 text-left shadow-lg">
          {hasil.map((m) => <li key={m.href}><button type="button" className="w-full px-4 py-2 text-left text-sm text-body hover:bg-pramuka-50" onClick={() => buka(m.href)}>{m.label}</button></li>)}
          {!hasil.length && <li className="px-4 py-2 text-sm text-muted">Menu tidak ditemukan</li>}
        </ul>
      )}
    </form>
  );
}

export default function Topbar({ role, menu, path, sesi, sekolah, zona }) {
  const [daftar, setDaftar] = useState([]);
  const [error, setError] = useState('');
  const [buka, setBuka] = useState(false);
  const muat = useCallback(() => muatNotifikasi(role).then((d) => { setDaftar(d); setError(''); }).catch((e) => setError(e.message)), [role]);
  useEffect(() => { muat(); setBuka(false); }, [muat, path]);

  const bulat = 'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-body shadow-sm hover:bg-pramuka-50';
  const akun = role === 'admin' ? { href: '/admin/pengaturan', label: 'Pengaturan' } : { href: '/pembina/profil', label: 'Profil' };

  return (
    <div className="relative z-30 mb-4 rounded-b-3xl bg-pramuka-800 px-4 pb-4 pt-4 md:mb-5 md:flex md:items-center md:justify-between md:gap-4 md:rounded-none md:bg-transparent md:px-0 md:py-0">
      <div className="mb-3 flex items-center gap-3 md:hidden">
        <Avatar nama={sesi.nama} />
        <div className="min-w-0 flex-1 text-white">
          <div className="truncate text-xs text-white/75">{sapaan(zona)}{sekolah ? ` • ${sekolah}` : ''}</div>
          <div className="truncate text-lg font-semibold leading-tight">{sesi.nama}</div>
        </div>
      </div>
      <CariMenu menu={menu} />
      <div className="absolute right-4 top-4 flex items-center gap-2 md:static">
        <div className="relative">
          <button type="button" className={bulat} aria-label={`Notifikasi (${daftar.length})`} aria-expanded={buka} onClick={() => { if (!buka) muat(); setBuka(!buka); }}>
            <Bell size={18} />
            {daftar.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-scarf px-1 text-[10px] font-semibold text-white">{daftar.length}</span>}
          </button>
          {buka && (
            <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-white p-2 shadow-lg">
              <div className="px-2 py-1 text-sm font-semibold text-heading">Pengingat</div>
              {error && <p className="px-2 py-1 text-sm text-red-700">{error}</p>}
              {!error && !daftar.length && <p className="px-2 py-2 text-sm text-muted">Tidak ada pengingat</p>}
              {daftar.map((n) => <Link key={n.teks} href={n.href} onClick={() => setBuka(false)} className="block rounded-xl px-2 py-2 text-sm text-body hover:bg-pramuka-50">{n.teks}</Link>)}
            </div>
          )}
        </div>
        <Link href={akun.href} className={`${bulat} !hidden md:!flex`} aria-label={akun.label}><Settings size={18} /></Link>
        <span className="hidden md:inline-flex"><Avatar nama={sesi.nama} /></span>
      </div>
    </div>
  );
}
