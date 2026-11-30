'use client';
import { useState } from 'react';
import { useData, Muat, Card, Judul, Table, Rentang, Field, Badge, Modal, Stat } from '@/components/ui';
import Ekspor from '@/components/Ekspor';
import { db } from '@/lib/db';
import { muatMaster, diRentang } from '@/lib/admin';
import { statusJurnal, persen } from '@/lib/rekap';
import { awalBulan, hariIni, fmtTanggal } from '@/lib/utils';

export default function RekapJurnal() {
  const [range, setRange] = useState(() => ({ dari: awalBulan(hariIni()), sampai: hariIni() }));
  const [siapa, setSiapa] = useState('');
  const [saring, setSaring] = useState('');
  const [lihat, setLihat] = useState(null);
  const state = useData(async () => {
    const [m, pertemuan] = await Promise.all([muatMaster('pembina', 'rombel', 'jadwal', 'libur'), diRentang('pertemuan', range.dari, range.sampai)]);
    const jurnal = await db.listIn('jurnal', 'pertemuan_id', pertemuan.map((p) => p.id));
    return { ...m, pertemuan, jurnal };
  }, [range.dari, range.sampai]);

  return (
    <>
      <Judul sub="Dibandingkan dengan jadwal yang sudah terlaksana (hari libur tidak dihitung)">Rekap Pengisian Jurnal</Judul>
      <Muat state={state}>
        {(d) => {
          const sesi = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, range.dari, range.sampai, d.g.zona_waktu);
          const ringkas = d.pembina.filter((p) => !siapa || p.id === siapa).map((p) => {
            const milik = sesi.filter((s) => s.jadwal.pembina_id === p.id);
            const terisi = milik.filter((s) => s.terisi).length;
            return { id: p.id, nama: p.nama, terjadwal: milik.length, terisi, belum: milik.length - terisi, persen: persen(terisi, milik.length) };
          });
          const detail = sesi.filter((s) => (!siapa || s.jadwal.pembina_id === siapa) && (!saring || (saring === 'terisi') === s.terisi)).map((s) => {
            const j = s.pertemuan && d.jurnal.find((x) => x.pertemuan_id === s.pertemuan.id);
            return {
              id: `${s.jadwal.id}${s.tanggal}`, tanggal: s.tanggal, nama: d.pembinaMap.get(s.jadwal.pembina_id)?.nama, rombel: d.rombelMap.get(s.jadwal.rombel_id)?.nama,
              status: s.terisi ? 'Terisi' : 'Belum', materi: j?.materi_latihan || '', kegiatan: j?.kegiatan || '', kendala: j?.kendala || '', tindak: j?.tindak_lanjut || '',
            };
          }).reverse();
          const total = ringkas.reduce((a, r) => ({ t: a.t + r.terjadwal, i: a.i + r.terisi }), { t: 0, i: 0 });
          const kRingkas = [{ key: 'nama', label: 'Pembina' }, { key: 'terjadwal', label: 'Terjadwal' }, { key: 'terisi', label: 'Terisi' }, { key: 'belum', label: 'Belum' }, { key: 'persen', label: '% Terisi' }];
          const kDetail = [{ key: 'tanggal', label: 'Tanggal' }, { key: 'nama', label: 'Pembina' }, { key: 'rombel', label: 'Rombel' }, { key: 'status', label: 'Status' }, { key: 'materi', label: 'Materi' }, { key: 'kegiatan', label: 'Kegiatan' }, { key: 'kendala', label: 'Kendala' }, { key: 'tindak', label: 'Tindak Lanjut' }];
          const sub = `${d.g.nama_sekolah} | ${range.dari} s.d. ${range.sampai}`;
          return (
            <>
              <Rentang {...range} onChange={setRange}>
                <Field label="Pembina">
                  <select className="input" value={siapa} onChange={(e) => setSiapa(e.target.value)}>
                    <option value="">Semua pembina</option>
                    {d.pembina.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
                  </select>
                </Field>
                <Field label="Status">
                  <select className="input" value={saring} onChange={(e) => setSaring(e.target.value)}>
                    <option value="">Semua</option><option value="terisi">Terisi</option><option value="belum">Belum</option>
                  </select>
                </Field>
              </Rentang>
              <div className="mb-4 grid grid-cols-3 gap-2">
                <Stat label="Terjadwal" nilai={total.t} /><Stat label="Terisi" nilai={total.i} /><Stat label="Persentase" nilai={`${persen(total.i, total.t)}%`} />
              </div>
              <Card title="Per pembina" actions={<Ekspor nama="rekap-jurnal" judul="Rekap Pengisian Jurnal" subjudul={sub} columns={kRingkas} rows={ringkas} />}>
                <Table columns={kRingkas} rows={ringkas} />
              </Card>
              <Card title="Rincian" actions={<Ekspor nama="rincian-jurnal" judul="Rincian Jurnal Pembina" subjudul={sub} columns={kDetail} rows={detail} />}>
                <Table
                  rows={detail}
                  columns={[
                    { key: 'tanggal', label: 'Tanggal', render: (r) => fmtTanggal(r.tanggal) }, ...kDetail.slice(1, 3),
                    { key: 'status', label: 'Status', render: (r) => <Badge jenis={r.status === 'Terisi' ? 'ok' : 'belum'}>{r.status}</Badge> },
                    { key: 'materi', label: 'Jurnal', render: (r) => (r.materi ? <button type="button" className="text-left font-semibold text-pramuka-700" onClick={() => setLihat(r)}>{r.materi}</button> : '-') },
                  ]}
                />
              </Card>
              {lihat && (
                <Modal title={`${lihat.rombel}, ${fmtTanggal(lihat.tanggal)}`} onClose={() => setLihat(null)}>
                  {kDetail.slice(1).filter((c) => !['rombel', 'status'].includes(c.key)).map((c) => <p key={c.key} className="mb-2 whitespace-pre-wrap text-sm"><strong>{c.label}:</strong> {lihat[c.key] || '-'}</p>)}
                </Modal>
              )}
            </>
          );
        }}
      </Muat>
    </>
  );
}
