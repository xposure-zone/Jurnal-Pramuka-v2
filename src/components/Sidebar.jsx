import Link from 'next/link';
import { LogOut, Tent, Compass } from 'lucide-react';

const AJAKAN = {
  admin: { href: '/admin/materi', judul: 'Bagikan materi', teks: 'Kirim bahan latihan ke pembina', tombol: 'Buat materi' },
  pembina: { href: '/pembina/ceklok', judul: 'Ceklok kehadiran', teks: 'Catat datang dan pulang latihan', tombol: 'Ceklok sekarang' },
};

export default function Sidebar({ role, menu, path, sekolah, onLogout }) {
  const ajakan = AJAKAN[role];
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col overflow-y-auto bg-surface p-4 lg:flex">
      <div className="mb-5 flex items-center gap-2 px-1">
        <span className="rounded-xl bg-pramuka-700 p-2 text-white"><Tent size={20} /></span>
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-tight text-heading">Jurnal Pembina</div>
          <div className="truncate text-xs text-muted">{sekolah || 'Pramuka'}</div>
        </div>
      </div>
      <nav className="space-y-1">
        {menu.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex items-center gap-3 rounded-full px-4 py-2 text-sm transition ${path === href ? 'bg-pramuka-700 font-medium text-white' : 'text-body hover:bg-pramuka-50'}`}>
            <Icon size={18} /> {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto pt-10">
        <div className="relative rounded-2xl bg-pramuka-700 px-3 pb-3 pt-8 text-center text-white">
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full bg-surface p-3 text-pramuka-700 shadow-md"><Compass size={24} /></span>
          <div className="text-sm font-semibold">{ajakan.judul}</div>
          <p className="mb-3 text-xs text-white/80">{ajakan.teks}</p>
          <Link href={ajakan.href} className="block rounded-full bg-surface py-2 text-sm font-semibold text-pramuka-800 hover:bg-pramuka-50">{ajakan.tombol}</Link>
        </div>
        <button type="button" className="btn-soft mt-3 w-full" onClick={onLogout}><LogOut size={16} /> Keluar</button>
      </div>
    </aside>
  );
}
