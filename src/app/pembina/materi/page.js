'use client';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { useData, Muat, Judul } from '@/components/ui';
import FeedMateri from '@/components/Postingan';
import { pembinaApi } from '@/lib/pembinaApi';
import useSekolah from '@/lib/useSekolah';

export default function MateriPembina() {
  const state = useData(() => pembinaApi('pembina_materi'));
  const info = useSekolah();
  const [cari, setCari] = useState('');
  return (
    <>
      <Judul sub="Materi yang dibagikan admin">Materi</Judul>
      <div className="relative mb-4">
        <input aria-label="Cari materi" className="input !rounded-full !py-2.5 pl-10" placeholder="Cari judul materi..." value={cari} onChange={(e) => setCari(e.target.value)} />
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      </div>
      <Muat state={state}>
        {(d) => <FeedMateri d={d} reload={state.reload} sekolah={info.nama} cari={cari} />}
      </Muat>
    </>
  );
}
