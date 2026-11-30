'use client';
import { useState } from 'react';
import { useData, Muat, Card, Judul, Table, Rentang, Field, Badge } from '@/components/ui';
import CrudCard from '@/components/CrudCard';
import Ekspor from '@/components/Ekspor';
import { db } from '@/lib/db';
import { muatMaster, diRentang } from '@/lib/admin';
import { rekapPembina } from '@/lib/rekap';
import { STATUS, LABEL, ZONA, awalBulan, fmtTanggal, fmtJam, hariIni } from '@/lib/utils';

const OFFSET = { 'Asia/Jakarta': '+07:00', 'Asia/Makassar': '+08:00', 'Asia/Jayapura': '+09:00' };
const jam24 = (iso, zona) => (iso ? fmtJam(iso, zona).replace('.', ':') : '');

export default function RekapPembina() {
  const [range, setRange] = useState(() => ({ dari: awalBulan(hariIni()), sampai: hariIni() }));
  const [siapa, setSiapa] = useState('');
  const state = useData(async () => {
    const [m, absen] = await Promise.all([muatMaster('pembina', 'jadwal', 'libur'), diRentang('absen_pembina', range.dari, range.sampai)]);
    return { ...m, absen };
  }, [range.dari, range.sampai]);

  return (
    <>
      <Judul>Rekap Absen Pembina</Judul>
      <Muat state={state}>
        {(d) => {
          const zona = d.g.zona_waktu;
          const label = ZONA.find((z) => z.value === zona)?.label;
          const pembina = d.pembina.filter((p) => !siapa || p.id === siapa);
          const ringkas = rekapPembina(pembina, d.absen, d.jadwal, d.libur, range.dari, range.sampai, zona);
          const detail = d.absen.filter((a) => !siapa || a.pembina_id === siapa).map((a) => ({
            ...a, nama: d.pembinaMap.get(a.pembina_id)?.nama, label: LABEL[a.status],
            datang: jam24(a.jam_datang, zona), pulang: jam24(a.jam_pulang, zona), jarak: a.jarak_meter ?? '', keterangan: a.keterangan || '',
          }));
          const kRingkas = [{ key: 'nama', label: 'Nama' }, ...STATUS.map((s) => ({ key: s, label: LABEL[s] })), { key: 'tanpaKeterangan', label: 'Tanpa Keterangan' }, { key: 'persen', label: '% Hadir' }];
          const kDetail = [{ key: 'tanggal', label: 'Tanggal' }, { key: 'nama', label: 'Nama' }, { key: 'label', label: 'Status' }, { key: 'datang', label: 'Datang' }, { key: 'pulang', label: 'Pulang' }, { key: 'jarak', label: 'Jarak (m)' }, { key: 'keterangan', label: 'Keterangan' }];
          const sub = `${d.g.nama_sekolah} | ${range.dari} s.d. ${range.sampai} (${label})`;
          const simpan = (f) => {
            const iso = (j) => (j && f.status === 'hadir' ? new Date(`${f.tanggal}T${j}:00${OFFSET[zona]}`).toISOString() : null);
            if (f.pulang && !f.datang) throw new Error('Isi jam datang terlebih dahulu.');
            if (f.pulang && f.pulang < f.datang) throw new Error('Jam pulang sebelum jam datang.');
            const row = { pembina_id: f.pembina_id, tanggal: f.tanggal, status: f.status, jam_datang: iso(f.datang), jam_pulang: iso(f.pulang), keterangan: f.keterangan || null };
            return f.id ? db.update('absen_pembina', f.id, row) : db.insert('absen_pembina', row);
          };
          return (
            <>
              <Rentang {...range} onChange={setRange}>
                <Field label="Pembina">
                  <select className="input" value={siapa} onChange={(e) => setSiapa(e.target.value)}>
                    <option value="">Semua pembina</option>
                    {d.pembina.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
                  </select>
                </Field>
              </Rentang>
              <Card title="Ringkasan" actions={<Ekspor nama="rekap-absen-pembina" judul="Rekap Absen Pembina" subjudul={sub} columns={kRingkas} rows={ringkas} />}>
                <Table columns={kRingkas} rows={ringkas} />
                <p className="mt-2 text-xs text-muted">Tanpa keterangan: hari berjadwal yang sudah lewat tanpa catatan apa pun.</p>
              </Card>
              <CrudCard
                title="Rincian & koreksi"
                rows={detail}
                cari={['nama', 'tanggal']}
                columns={kDetail.map((c) => (c.key === 'tanggal' ? { ...c, render: (r) => fmtTanggal(r.tanggal) } : c.key === 'label' ? { ...c, render: (r) => <Badge jenis={r.status}>{r.label}</Badge> } : c))}
                baru={{ pembina_id: siapa, tanggal: d.g.today, status: 'hadir', datang: '', pulang: '', keterangan: '' }}
                fields={[
                  { key: 'pembina_id', label: 'Pembina', type: 'select', required: true, options: d.pembina.map((p) => ({ value: p.id, label: p.nama })) },
                  { key: 'tanggal', label: 'Tanggal', type: 'date', required: true },
                  { key: 'status', label: 'Status', type: 'select', required: true, options: STATUS.map((s) => ({ value: s, label: LABEL[s] })) },
                  { key: 'datang', label: `Jam datang (${label}, hanya untuk Hadir)`, type: 'time' },
                  { key: 'pulang', label: `Jam pulang (${label})`, type: 'time' },
                  { key: 'keterangan', label: 'Keterangan', type: 'textarea' },
                ]}
                simpan={async (f) => simpan(f)}
                hapus={(r) => db.remove('absen_pembina', r.id)}
                onDone={state.reload}
                tools={<Ekspor nama="rincian-absen-pembina" judul="Rincian Absen Pembina" subjudul={sub} columns={kDetail} rows={detail} />}
              />
            </>
          );
        }}
      </Muat>
    </>
  );
}
