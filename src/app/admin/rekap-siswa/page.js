'use client';
import { useState } from 'react';
import { useData, Muat, Card, Judul, Table, Rentang, Field, Badge, Empty } from '@/components/ui';
import Ekspor from '@/components/Ekspor';
import ImportModal from '@/components/ImportModal';
import { db } from '@/lib/db';
import { muatMaster, diRentang, labelRombel } from '@/lib/admin';
import { rekapSiswa, persen } from '@/lib/rekap';
import { KOLOM_ABSEN, validasiAbsen, simpanAbsen } from '@/lib/imporAbsen';
import { STATUS, LABEL, awalBulan, hariIni, fmtTanggal } from '@/lib/utils';

export default function RekapSiswa() {
  const [range, setRange] = useState(() => ({ dari: awalBulan(hariIni()), sampai: hariIni() }));
  const [rombelId, setRombelId] = useState('');
  const [siswaId, setSiswaId] = useState('');
  const state = useData(async () => {
    const [m, pertemuan] = await Promise.all([muatMaster('rombel', 'siswa', 'jadwal', 'libur'), diRentang('pertemuan', range.dari, range.sampai)]);
    const absen = await db.listIn('absen_siswa', 'pertemuan_id', pertemuan.map((p) => p.id));
    return { ...m, pertemuan, absen };
  }, [range.dari, range.sampai]);

  return (
    <>
      <Judul sub="Rekap kehadiran per kelas / rombel dan per siswa">Rekap Absen Siswa</Judul>
      <Muat state={state}>
        {(d) => {
          const rombel = d.rombelMap.get(rombelId) || d.rombel[0];
          const pt = new Map(d.pertemuan.map((p) => [p.id, p]));
          const perRombel = d.rombel.map((r) => {
            const data = d.absen.filter((a) => pt.get(a.pertemuan_id)?.rombel_id === r.id);
            const h = Object.fromEntries(STATUS.map((s) => [s, data.filter((a) => a.status === s).length]));
            return { id: r.id, nama: labelRombel(r), pertemuan: new Set(data.map((a) => a.pertemuan_id)).size, ...h, persen: persen(h.hadir, data.length) };
          });
          const siswaRows = rombel ? rekapSiswa(d.siswa, d.absen, d.pertemuan, rombel.id, range.dari, range.sampai) : [];
          const detail = d.absen.filter((a) => pt.get(a.pertemuan_id)?.rombel_id === rombel?.id && (!siswaId || a.siswa_id === siswaId)).map((a) => {
            const s = d.siswaMap.get(a.siswa_id);
            return { id: a.id, nis: s?.nis, nama: s?.nama || '-', tanggal: pt.get(a.pertemuan_id).tanggal, status: a.status, keterangan: a.keterangan || '' };
          }).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.nama.localeCompare(b.nama));
          const hitung = STATUS.map((s) => ({ key: s, label: LABEL[s] }));
          const kRombel = [{ key: 'nama', label: 'Rombel' }, { key: 'pertemuan', label: 'Pertemuan' }, ...hitung, { key: 'persen', label: '% Hadir' }];
          const kSiswa = [{ key: 'nis', label: 'NIS', teks: true }, { key: 'nama', label: 'Nama' }, ...hitung, { key: 'total', label: 'Total' }, { key: 'persen', label: '% Hadir' }];
          const kDetail = [KOLOM_ABSEN[0], { key: 'nama', label: 'Nama' }, ...KOLOM_ABSEN.slice(1)];
          const sub = `${d.g.nama_sekolah} | ${range.dari} s.d. ${range.sampai}`;
          return (
            <>
              <Rentang {...range} onChange={setRange}>
                <Field label="Rombel">
                  <select className="input" value={rombel?.id || ''} onChange={(e) => { setRombelId(e.target.value); setSiswaId(''); }}>
                    {d.rombel.map((r) => <option key={r.id} value={r.id}>{labelRombel(r)}</option>)}
                  </select>
                </Field>
                <Field label="Siswa (rincian)">
                  <select className="input" value={siswaId} onChange={(e) => setSiswaId(e.target.value)}>
                    <option value="">Semua siswa</option>
                    {siswaRows.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
                  </select>
                </Field>
              </Rentang>
              <Card title="Rekap per rombel" actions={<Ekspor nama="rekap-per-rombel" judul="Rekap Absen Siswa per Rombel" subjudul={sub} columns={kRombel} rows={perRombel} />}>
                <Table columns={kRombel} rows={perRombel} />
              </Card>
              {!rombel ? <Card><Empty /></Card> : (
                <>
                  <Card title={`Per siswa: ${rombel.nama}`} actions={<Ekspor nama={`rekap-siswa-${rombel.nama}`} judul={`Rekap Absen Siswa ${rombel.nama}`} subjudul={sub} columns={kSiswa} rows={siswaRows} />}>
                    <Table columns={kSiswa} rows={siswaRows} />
                  </Card>
                  <Card title="Rincian presensi" actions={(
                    <>
                      <ImportModal
                        judul="Impor presensi siswa"
                        namaTemplate="template-absen-siswa"
                        catatan="Status: hadir, izin, sakit, atau alpa. Data dengan siswa dan tanggal yang sama akan ditimpa. Tanggal tanpa data sebelumnya dicatat pada rombel siswa saat ini."
                        columns={KOLOM_ABSEN}
                        contoh={[]}
                        validasi={(data) => validasiAbsen(data, d.siswa, d.g.today)}
                        simpan={(items) => simpanAbsen(items, d.jadwal, d.libur)}
                        onDone={state.reload}
                      />
                      <Ekspor nama={`presensi-${rombel.nama}`} judul={`Rincian Presensi ${rombel.nama}`} subjudul={sub} columns={kDetail} rows={detail} />
                    </>
                  )}>
                    <Table columns={kDetail.map((c) => (c.key === 'tanggal' ? { ...c, render: (r) => fmtTanggal(r.tanggal) } : c.key === 'status' ? { ...c, render: (r) => <Badge jenis={r.status}>{LABEL[r.status]}</Badge> } : c))} rows={detail} />
                  </Card>
                </>
              )}
            </>
          );
        }}
      </Muat>
    </>
  );
}
