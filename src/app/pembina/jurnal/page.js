'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, ChevronDown, Pencil, Plus, SlidersHorizontal } from 'lucide-react';
import usePembina from '@/components/usePembina';
import PilihSesi from '@/components/PilihSesi';
import ChipKehadiran from '@/components/ChipKehadiran';
import { Muat, Card, Judul, Field, Pesan, Empty, useAksi } from '@/components/ui';
import { pembinaApi } from '@/lib/pembinaApi';
import { statusJurnal } from '@/lib/rekap';
import { fmtTanggal, tambahHari, petakan } from '@/lib/utils';

const ISIAN = [
  ['materi_latihan', 'Materi latihan', true, 'MT'], ['kegiatan', 'Uraian kegiatan', true, 'KG'],
  ['kendala', 'Kendala', false, 'KD'], ['tindak_lanjut', 'Tindak lanjut', false, 'TL'],
];
const ddmm = (t) => `${t.slice(8, 10)}.${t.slice(5, 7)}`;
const PERIODE = [['60', '60 hari terakhir'], ['30', '30 hari terakhir'], ['0', 'Semua']];

function FormJurnal({ data, jadwalId, tanggal, reload, selesai }) {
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
      selesai();
    }, 'Jurnal tersimpan.');
  };
  const rombel = data.rombelMap.get(data.jadwal.find((j) => j.id === jadwalId)?.rombel_id)?.nama;
  return (
    <Card title={lama ? 'Ubah jurnal' : 'Jurnal baru'}>
      <div className="mb-3">
        {pertemuan && data.absen_siswa.some((a) => a.pertemuan_id === pertemuan.id)
          ? <ChipKehadiran data={data} pertemuan={pertemuan} rombelNama={rombel} />
          : <Link href="/pembina/absen-siswa" className="text-xs font-semibold text-pramuka-700">Absen siswa belum diisi. Isi absen dulu</Link>}
      </div>
      <form onSubmit={kirim} className="space-y-3">
        {ISIAN.map(([k, label, wajib]) => (
          <Field key={k} label={label + (wajib ? ' *' : '')}>
            <textarea className="input" rows={k === 'kegiatan' ? 4 : 2} required={wajib} maxLength={k === 'materi_latihan' ? 500 : k === 'kegiatan' ? 5000 : 2000} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </Field>
        ))}
        <Pesan pesan={pesan} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan jurnal'}</button>
      </form>
    </Card>
  );
}

function Lembar({ d, pilih, setPilih, reload, onTutup }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onTutup();
    window.addEventListener('keydown', f);
    const lama = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', f); document.body.style.overflow = lama; };
  }, [onTutup]);
  const tanggal = pilih.tanggal || d.today;
  return (
    <div role="dialog" aria-modal="true" aria-label="Isi jurnal" className="fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-[720px] pb-10">
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-canvas/95 px-3 py-3 backdrop-blur">
          <button type="button" onClick={onTutup} aria-label="Kembali" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-body"><ArrowLeft size={18} /></button>
          <span className="text-sm font-semibold text-heading">Isi jurnal</span>
        </div>
        <div className="space-y-3 px-4 pt-4">
          <Card><PilihSesi data={d} tanggal={tanggal} jadwalId={pilih.jadwalId} onChange={(t, j) => setPilih({ tanggal: t, jadwalId: j })} /></Card>
          {pilih.jadwalId && <FormJurnal key={`${pilih.jadwalId}${tanggal}`} data={d} jadwalId={pilih.jadwalId} tanggal={tanggal} reload={reload} selesai={onTutup} />}
        </div>
      </div>
    </div>
  );
}

function KartuJurnal({ d, j, onUbah }) {
  const [lebar, setLebar] = useState(false);
  const jd = d.jadwal.find((x) => x.id === j.p.jadwal_id);
  const rombel = d.rombelMap.get(j.p.rombel_id)?.nama;
  return (
    <li className="card p-4">
      <div className="flex items-start gap-3">
        <span className="rounded-full bg-pramuka-700 px-3 py-1 text-xs font-semibold text-white">{ddmm(j.p.tanggal)}</span>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold leading-tight text-heading">{rombel}</div>
          <div className="text-xs text-muted">{fmtTanggal(j.p.tanggal)}{jd ? ` • ${jd.jam_mulai.slice(0, 5)}` : ''}</div>
        </div>
      </div>
      <button type="button" onClick={() => setLebar(!lebar)} aria-expanded={lebar} className="mt-3 block w-full space-y-2 text-left">
        {ISIAN.filter(([k]) => j[k]).map(([k, label, , tag]) => (
          <div key={k} className="flex gap-2 text-sm">
            <span title={label} className="mt-0.5 h-fit rounded-md bg-pramuka-50 px-1.5 py-0.5 text-[11px] font-semibold text-muted">{tag}</span>
            <span className={`min-w-0 flex-1 whitespace-pre-wrap break-words ${lebar ? '' : 'line-clamp-2'}`}>{j[k]}</span>
          </div>
        ))}
      </button>
      <div className="mt-3 flex items-center justify-between gap-2">
        <ChipKehadiran data={d} pertemuan={j.p} rombelNama={rombel} />
        {j.p.jadwal_id && (
          <button type="button" onClick={onUbah} aria-label={`Ubah jurnal ${rombel}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f3e9] text-[#256a29]"><Pencil size={16} /></button>
        )}
      </div>
    </li>
  );
}

export default function Jurnal() {
  const state = usePembina();
  const [pilih, setPilih] = useState({ tanggal: '', jadwalId: '' });
  const [lembar, setLembar] = useState(false);
  const [semua, setSemua] = useState(false);
  const [saring, setSaring] = useState({ rombel: '', periode: '60' });
  const [filterBuka, setFilterBuka] = useState(false);
  const buka = (tanggal, jadwalId) => { setPilih({ tanggal, jadwalId }); setLembar(true); };
  return (
    <Muat state={state}>
      {(d) => {
        const pt = petakan(d.pertemuan);
        const batasTgl = saring.periode === '0' ? '' : tambahHari(d.today, -Number(saring.periode));
        const terisi = d.jurnal.map((j) => ({ ...j, p: pt.get(j.pertemuan_id) })).filter((j) => j.p)
          .filter((j) => (!saring.rombel || j.p.rombel_id === saring.rombel) && (!batasTgl || j.p.tanggal >= batasTgl))
          .sort((a, b) => b.p.tanggal.localeCompare(a.p.tanggal));
        const belum = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, tambahHari(d.today, -60), d.today, d.zona).filter((s) => !s.terisi).reverse();
        const tampilBelum = semua ? belum : belum.slice(0, 3);
        return (
          <>
            <Judul>Jurnal Latihan</Judul>
            {belum.length > 0 && (
              <section className="mb-4 rounded-3xl border border-gold/50 bg-[#fdf0db] p-3" aria-label="Belum isi jurnal">
                <div className="mb-2 flex items-center gap-3 px-1">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/25 text-[#8a4c00]"><Bookmark size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[#8a4c00]">Belum isi jurnal</div>
                    <div className="text-xs text-[#8a4c00] opacity-80">Ketuk untuk mengisi sesi yang tertunda</div>
                  </div>
                  <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-gold px-2 text-sm font-semibold text-[#2b2118]">{belum.length}</span>
                </div>
                <ul className="space-y-2">
                  {tampilBelum.map((s) => (
                    <li key={`${s.jadwal.id}${s.tanggal}`}>
                      <button type="button" onClick={() => buka(s.tanggal, s.jadwal.id)} className="flex w-full items-center gap-3 rounded-2xl border-l-4 border-gold bg-surface p-3 text-left transition active:scale-[0.98]">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-heading">{d.rombelMap.get(s.jadwal.rombel_id)?.nama}</span>
                          <span className="block text-xs text-muted">{fmtTanggal(s.tanggal)} • {s.jadwal.jam_mulai.slice(0, 5)}</span>
                        </span>
                        <span className="rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold text-[#8a4c00]">Isi ›</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {belum.length > 3 && <button type="button" onClick={() => setSemua(!semua)} className="mx-auto mt-2 block text-xs font-semibold text-[#8a4c00]">{semua ? 'Tampilkan lebih sedikit' : `Lihat semua (${belum.length})`}</button>}
              </section>
            )}

            <div className="card mb-4">
              <button type="button" onClick={() => setFilterBuka(!filterBuka)} aria-expanded={filterBuka} className="flex w-full items-center gap-3 p-3 text-left">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pramuka-50 text-pramuka-700"><SlidersHorizontal size={18} /></span>
                <span className="flex-1"><span className="block text-sm font-semibold text-heading">Filter</span><span className="block text-xs text-muted">Rombel & periode</span></span>
                <ChevronDown size={18} className={`text-muted transition ${filterBuka ? 'rotate-180' : ''}`} />
              </button>
              {filterBuka && (
                <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2">
                  <Field label="Rombel">
                    <select className="input" value={saring.rombel} onChange={(e) => setSaring({ ...saring, rombel: e.target.value })}>
                      <option value="">Semua rombel</option>
                      {d.rombel.map((r) => <option key={r.id} value={r.id}>{r.nama}</option>)}
                    </select>
                  </Field>
                  <Field label="Periode">
                    <select className="input" value={saring.periode} onChange={(e) => setSaring({ ...saring, periode: e.target.value })}>
                      {PERIODE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </Field>
                </div>
              )}
            </div>

            {terisi.length ? (
              <ul className="grid gap-3 md:grid-cols-2">
                {terisi.map((j) => <KartuJurnal key={j.id} d={d} j={j} onUbah={() => buka(j.p.tanggal, j.p.jadwal_id)} />)}
              </ul>
            ) : <div className="card"><Empty teks="Belum ada jurnal pada filter ini" /></div>}

            <button type="button" onClick={() => buka(d.today, '')} aria-label="Isi jurnal baru"
              className="fixed bottom-24 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-pramuka-700 text-white shadow-lg transition active:scale-95 lg:bottom-8 lg:right-8"><Plus size={26} /></button>
            {lembar && <Lembar d={d} pilih={pilih} setPilih={setPilih} reload={state.reload} onTutup={() => setLembar(false)} />}
          </>
        );
      }}
    </Muat>
  );
}
