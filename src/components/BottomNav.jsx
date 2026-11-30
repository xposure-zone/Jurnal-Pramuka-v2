'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MoreHorizontal, LogOut } from 'lucide-react';
import { Modal } from './ui';

export default function BottomNav({ menu, path, onLogout }) {
  const [lain, setLain] = useState(false);
  const utama = menu.slice(0, 4);
  const sisa = menu.slice(4);
  const item = (aktif) => `flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium ${aktif ? 'bg-pramuka-700 text-white' : 'text-muted'}`;
  return (
    <>
      <nav className="fixed inset-x-3 bottom-3 z-40 flex gap-1 rounded-2xl border border-line bg-white/85 p-1 shadow-lg backdrop-blur-md md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {utama.map(({ href, short, label, icon: Icon }) => (
          <Link key={href} href={href} className={item(path === href)}><Icon size={20} />{short || label}</Link>
        ))}
        <button type="button" className={item(sisa.some((m) => m.href === path))} onClick={() => setLain(true)}><MoreHorizontal size={20} />Lainnya</button>
      </nav>
      {lain && (
        <Modal title="Menu lainnya" onClose={() => setLain(false)}>
          <div className="grid grid-cols-2 gap-2">
            {sisa.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setLain(false)} className="btn-soft !justify-start"><Icon size={18} />{label}</Link>
            ))}
            <button type="button" className="btn-danger !justify-start" onClick={onLogout}><LogOut size={18} /> Keluar</button>
          </div>
        </Modal>
      )}
    </>
  );
}
