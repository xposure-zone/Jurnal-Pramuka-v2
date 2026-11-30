'use client';
import { useState } from 'react';
import usePembina from '@/components/usePembina';
import PilihSesi from '@/components/PilihSesi';
import { Muat, Card, Judul, Field, Pesan, Empty, useAksi } from '@/components/ui';
import { pembinaApi } from '@/lib/pembinaApi';
import { statusJurnal } from '@/lib/rekap';
import { fmtTanggal, tambahHari, petakan } from '@/lib/utils';

const ISIAN = [
  ['materi_latihan', 'Materi latihan', true], ['kegiatan', 'Uraian kegiatan', true],
  ['kendala', 'Kendala', false], ['tindak_lanjut', 'Tindak lanjut', false],
];

function FormJurnal({ data, jadwalId, tanggal, reload }) {
  const pertemuan = data.pertemuan.find((p) => p.jadwal_id === jadwalId && p.tanggal === tanggal);
  const lama = data.jurnal.find((j) => j.pertemuan_id === pertemuan?.id);
  const [form, setForm] = useState(() => Object.fromEntries(ISIAN.map(([k]) => [k, lama?.[k] || ''])));
  const { busy, pesan, jalankan } = useAksi();
  const kirim = (e) => {
    e.preventDefault();
    jalankan(async () => {
      await pembinaApi('pembina_simpan_jurnal', {
        p_jadwal: jadwalId, p_tanggal: tanggal, p_materi: form.materi_latihan,
        p_kegiatan: form.kegiatan, p_kendala: form.kendala, p_tindak: form.tindak_lanjut,
      });
      await reload();
    }, 'Jurnal tersimpan.');
  };
  return (
    <Card title={lama ? 'Ubah jurnal' : 'Jurnal baru'}>
      <form onSubmit={kirim} className="space-y-3">
        {ISIAN.map(([k, label, wajib]) => (
          <Field key={k} label={label + (wajib ? ' *' : '')}>
            <textarea className="input" rows={k === 'kegiatan' ? 4 : 2} required={wajib} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </Field>
        ))}
        <Pesan pesan={pesan} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan jurnal'}</button>
      </form>
    </Card>
  );
}

export default function Jurnal() {
  const state = usePembina();
  const [pilih, setPilih] = useState({ tanggal: '', jadwalId: '' });
  const buka = (tanggal, jadwalId) => { setPilih({ tanggal, jadwalId }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  return (
    <Muat state={state}>
      {(d) => {
        const tanggal = pilih.tanggal || d.today;
        const pt = petakan(d.pertemuan);
        const terisi = d.jurnal.map((j) => ({ ...j, p: pt.get(j.pertemuan_id) })).filter((j) => j.p).sort((a, b) => b.p.tanggal.localeCompare(a.p.tanggal));
        const belum = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, tambahHari(d.today, -60), d.today, d.zona).filter((s) => !s.terisi).reverse();
        return (
          <>
            <Judul>Jurnal Latihan</Judul>
            <Card><PilihSesi data={d} tanggal={tanggal} jadwalId={pilih.jadwalId} onChange={(t, j) => setPilih({ tanggal: t, jadwalId: j })} /></Card>
            {pilih.jadwalId && <FormJurnal key={`${pilih.jadwalId}${tanggal}`} data={d} jadwalId={pilih.jadwalId} tanggal={tanggal} reload={state.reload} />}
            {belum.length > 0 && (
              <Card title={`Belum diisi (60 hari): ${belum.length}`}>
                <div className="flex flex-wrap gap-2">
                  {belum.map((s) => <button key={`${s.jadwal.id}${s.tanggal}`} type="button" className="btn-danger" onClick={() => buka(s.tanggal, s.jadwal.id)}>{fmtTanggal(s.tanggal)}: {d.rombelMap.get(s.jadwal.rombel_id)?.nama}</button>)}
                </div>
              </Card>
            )}
            <Card title="Jurnal terisi">
              {!terisi.length && <Empty />}
              {terisi.map((j) => (
                <details key={j.id} className="mb-2 rounded-xl border border-line bg-white p-3">
                  <summary className="cursor-pointer text-sm font-semibold">{fmtTanggal(j.p.tanggal)}: {d.rombelMap.get(j.p.rombel_id)?.nama} - {j.materi_latihan}</summary>
                  {ISIAN.slice(1).map(([k, label]) => <p key={k} className="mt-2 whitespace-pre-wrap text-sm"><strong>{label}:</strong> {j[k] || '-'}</p>)}
                  {j.p.jadwal_id && <button type="button" className="btn-soft mt-2" onClick={() => buka(j.p.tanggal, j.p.jadwal_id)}>Ubah</button>}
                </details>
              ))}
            </Card>
          </>
        );
      }}
    </Muat>
  );
}
