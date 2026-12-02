'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MoreHorizontal, LogOut } from 'lucide-react';
import { Modal } from './ui';

export default function BottomNav({ role, menu, path, onLogout }) {
  const [lain, setLain] = useState(false);
  const jumlah = role === 'pembina' ? 5 : 4;
  const utama = menu.slice(0, jumlah);
  const sisa = menu.slice(jumlah);
  const item = (aktif) => `flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-medium transition ${aktif ? 'bg-pramuka-700 text-white' : 'text-muted'}`;
  return (
    <>
      <nav className="fixed inset-x-3 bottom-3 z-40 flex gap-1 mx-auto max-w-[720px] rounded-full border border-line bg-surface/90 p-1 shadow-lg backdrop-blur-md lg:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {utama.map(({ href, short, label, icon: Icon }) => (
          <Link key={href} href={href} className={item(path === href)}><Icon size={20} />{short || label}</Link>
        ))}
        {sisa.length > 0 && role !== 'pembina' && <button type="button" className={item(sisa.some((m) => m.href === path))} onClick={() => setLain(true)}><MoreHorizontal size={20} />Lainnya</button>}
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
