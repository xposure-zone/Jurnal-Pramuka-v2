'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { periksaSesi, logout } from '@/lib/session';
import { infoPublik } from '@/lib/db';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import Topbar from './Topbar';
import { Loading, Pesan } from './ui';

export default function AppShell({ role, menu, children }) {
  const router = useRouter();
  const path = usePathname();
  const [sesi, setSesi] = useState(null);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let hidup = true;
    periksaSesi(role)
      .then((s) => {
        if (!hidup) return;
        if (!s) { router.replace('/login'); return; }
        setSesi(s);
        infoPublik().then((i) => hidup && setInfo(i)).catch(() => {});
      })
      .catch((e) => hidup && setError(e.message));
    return () => { hidup = false; };
  }, [role, router]);

  const sekolah = info?.nama_sekolah || '';
  const zona = info?.zona_waktu || 'Asia/Jakarta';
  if (error) return <div className="p-4"><Pesan pesan={{ ok: false, teks: error }} /></div>;
  if (!sesi) return <Loading />;
  const keluar = async () => { await logout(); router.replace('/login'); };

  return (
    <div className="min-h-screen">
      <Sidebar role={role} menu={menu} path={path} sekolah={sekolah} onLogout={keluar} />
      <main className="pb-28 lg:ml-60 lg:px-6 lg:pb-10 lg:pt-5">
        <div className={`mx-auto ${role === 'admin' ? 'max-w-[960px]' : 'max-w-[720px]'} lg:max-w-6xl`}>
          <Topbar role={role} menu={menu} path={path} sesi={sesi} sekolah={sekolah} zona={zona} onLogout={keluar} />
          <div className="px-4 lg:px-0">{children}</div>
        </div>
      </main>
      <BottomNav role={role} menu={menu} path={path} onLogout={keluar} />
    </div>
  );
}
