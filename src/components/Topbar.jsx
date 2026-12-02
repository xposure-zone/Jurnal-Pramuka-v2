'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Settings, Search, MoreVertical, LogOut } from 'lucide-react';
import { muatNotifikasi } from '@/lib/notifikasi';
import { sapaan } from '@/lib/utils';
import Avatar from './Avatar';
import PilihTema from './Tema';

function CariMenu({ menu }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const hasil = q.trim() ? menu.filter((m) => m.label.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const buka = (href) => { setQ(''); document.activeElement?.blur(); router.push(href); };
  return (
    <form className="relative w-full lg:max-w-xs" onSubmit={(e) => { e.preventDefault(); if (hasil[0]) buka(hasil[0].href); }}>
      <input aria-label="Cari menu" className="w-full rounded-full bg-surface py-2 pl-4 pr-10 text-base text-heading shadow-sm outline-none focus:ring-2 focus:ring-gold lg:text-sm" placeholder="Cari menu..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} />
      <Search size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
      {q.trim() && (
        <ul className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl bg-surface py-1 text-left shadow-lg">
          {hasil.map((m) => <li key={m.href}><button type="button" className="w-full px-4 py-2 text-left text-sm text-body hover:bg-pramuka-50" onClick={() => buka(m.href)}>{m.label}</button></li>)}
          {!hasil.length && <li className="px-4 py-2 text-sm text-muted">Menu tidak ditemukan</li>}
        </ul>
      )}
    </form>
  );
}

export default function Topbar({ role, menu, path, sesi, sekolah, zona, onLogout }) {
  const [daftar, setDaftar] = useState([]);
  const [error, setError] = useState('');
  const [buka, setBuka] = useState(false);
  const [titik, setTitik] = useState(false);
  const muat = useCallback(() => muatNotifikasi(role).then((d) => { setDaftar(d); setError(''); }).catch((e) => setError(e.message)), [role]);
  useEffect(() => { muat(); setBuka(false); setTitik(false); }, [muat, path]);

  const bulat = 'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-body shadow-sm hover:bg-pramuka-50';
  const akun = role === 'admin' ? { href: '/admin/pengaturan', label: 'Pengaturan' } : { href: '/pembina/profil', label: 'Profil' };

  const tambahan = role === 'pembina' ? menu.slice(5) : [];

  return (
    <div className="relative z-30 mb-4 rounded-b-3xl border-b border-line bg-pramuka-800 px-4 pb-4 pt-4 lg:mb-5 lg:flex lg:items-center lg:justify-between lg:gap-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
      <div className="flex items-center gap-3 pr-24 lg:hidden">
        <Avatar nama={sesi.nama} />
        <div className="min-w-0 flex-1 text-white">
          <div className="truncate text-xs text-white/75">{sapaan(zona)}{sekolah ? ` • ${sekolah}` : ''}</div>
          <div className="truncate text-lg font-semibold leading-tight">{sesi.nama}</div>
        </div>
      </div>
      <div className={role === 'admin' ? 'mt-3 lg:mt-0' : 'hidden lg:block'}><CariMenu menu={menu} /></div>
      <div className="absolute right-4 top-4 flex items-center gap-2 lg:static">
        <div className="relative">
          <button type="button" className={bulat} aria-label={`Notifikasi (${daftar.length})`} aria-expanded={buka} onClick={() => { if (!buka) muat(); setBuka(!buka); setTitik(false); }}>
            <Bell size={18} />
            {daftar.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-scarf px-1 text-[10px] font-semibold text-white">{daftar.length}</span>}
          </button>
          {buka && (
            <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-line bg-surface p-2 shadow-lg">
              <div className="px-2 py-1 text-sm font-semibold text-heading">Pengingat</div>
              {error && <p className="px-2 py-1 text-sm text-red-700">{error}</p>}
              {!error && !daftar.length && <p className="px-2 py-2 text-sm text-muted">Tidak ada pengingat</p>}
              {daftar.map((n) => <Link key={n.teks} href={n.href} onClick={() => setBuka(false)} className="block rounded-xl px-2 py-2 text-sm text-body hover:bg-pramuka-50">{n.teks}</Link>)}
            </div>
          )}
        </div>
        <div className="relative lg:hidden">
          <button type="button" className={bulat} aria-label="Menu akun" aria-expanded={titik} onClick={() => { setTitik(!titik); setBuka(false); }}><MoreVertical size={18} /></button>
          {titik && (
            <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-lg">
              {tambahan.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setTitik(false)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-body hover:bg-pramuka-50"><Icon size={16} />{label}</Link>
              ))}
              <div className="px-1 py-2">
                <div className="mb-1 px-2 text-xs text-muted">Tema tampilan</div>
                <PilihTema />
              </div>
              <button type="button" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-red-700 hover:bg-pramuka-50" onClick={onLogout}><LogOut size={16} />Keluar</button>
            </div>
          )}
        </div>
        <Link href={akun.href} className={`${bulat} !hidden lg:!flex`} aria-label={akun.label}><Settings size={18} /></Link>
        <span className="hidden lg:inline-flex"><Avatar nama={sesi.nama} /></span>
      </div>
    </div>
  );
}
