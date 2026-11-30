'use client';
import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useData, Muat, Card, Judul, Empty } from '@/components/ui';
import Komentar from '@/components/Komentar';
import Lampiran from '@/components/Lampiran';
import { pembinaApi } from '@/lib/pembinaApi';
import { fmtWaktu } from '@/lib/utils';

export default function MateriPembina() {
  const state = useData(() => pembinaApi('pembina_materi'));
  const [buka, setBuka] = useState(null);
  return (
    <>
      <Judul sub="Materi yang dibagikan admin">Materi</Judul>
      <Muat state={state}>
        {(d) => (d.materi.length ? d.materi.map((m) => {
          const komentar = d.komentar.filter((k) => k.materi_id === m.id).map((k) => ({ ...k, bisaHapus: k.milik_saya }));
          return (
            <Card key={m.id} title={m.judul}>
              <p className="mb-1 text-xs text-muted">{fmtWaktu(m.dibuat_pada)}</p>
              {m.deskripsi && <p className="mb-3 whitespace-pre-wrap text-sm">{m.deskripsi}</p>}
              <Lampiran materi={m} />
              <button type="button" className="mt-3 flex items-center gap-1 text-sm font-semibold text-pramuka-700" onClick={() => setBuka(buka === m.id ? null : m.id)}>
                <MessageCircle size={16} /> {komentar.length} komentar
              </button>
              {buka === m.id && (
                <div className="mt-3">
                  <Komentar
                    komentar={komentar}
                    onKirim={async (isi, parent) => { await pembinaApi('pembina_komentar', { p_materi: m.id, p_parent: parent, p_isi: isi }); await state.reload(); }}
                    onHapus={async (id) => { await pembinaApi('pembina_hapus_komentar', { p_id: id }); await state.reload(); }}
                  />
                </div>
              )}
            </Card>
          );
        }) : <Card><Empty /></Card>)}
      </Muat>
    </>
  );
}
