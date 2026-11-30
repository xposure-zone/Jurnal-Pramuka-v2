'use client';
import { useState } from 'react';
import usePembina from '@/components/usePembina';
import Ekspor from '@/components/Ekspor';
import { Muat, Card, Judul, Stat, Table, Rentang, Badge } from '@/components/ui';
import { rekapPembina, statusJurnal } from '@/lib/rekap';
import { fmtTanggal, fmtJam, awalBulan, petakan, LABEL } from '@/lib/utils';

export default function Riwayat() {
  const state = usePembina();
  const [range, setRange] = useState(null);
  return (
    <Muat state={state}>
      {(d) => {
        const r = range || { dari: awalBulan(d.today), sampai: d.today };
        const dalam = (t) => t >= r.dari && t <= r.sampai;
        const [ringkas] = rekapPembina([d.profil], d.absen_pembina, d.jadwal, d.libur, r.dari, r.sampai, d.zona);
        const sesi = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, r.dari, r.sampai, d.zona);
        const absen = d.absen_pembina.filter((a) => dalam(a.tanggal)).map((a) => ({
          id: a.id, tanggal: a.tanggal, status: LABEL[a.status], kode: a.status,
          datang: fmtJam(a.jam_datang, d.zona), pulang: fmtJam(a.jam_pulang, d.zona), keterangan: a.keterangan || '',
        }));
        const pt = petakan(d.pertemuan);
        const jurnal = d.jurnal.map((j) => ({ ...j, p: pt.get(j.pertemuan_id) })).filter((j) => j.p && dalam(j.p.tanggal))
          .map((j) => ({ id: j.id, tanggal: j.p.tanggal, rombel: d.rombelMap.get(j.p.rombel_id)?.nama, materi: j.materi_latihan, kegiatan: j.kegiatan, kendala: j.kendala || '', tindak: j.tindak_lanjut || '' }))
          .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
        const kAbsen = [{ key: 'tanggal', label: 'Tanggal' }, { key: 'status', label: 'Status' }, { key: 'datang', label: 'Datang' }, { key: 'pulang', label: 'Pulang' }, { key: 'keterangan', label: 'Keterangan' }];
        const kJurnal = [{ key: 'tanggal', label: 'Tanggal' }, { key: 'rombel', label: 'Rombel' }, { key: 'materi', label: 'Materi' }, { key: 'kegiatan', label: 'Kegiatan' }, { key: 'kendala', label: 'Kendala' }, { key: 'tindak', label: 'Tindak Lanjut' }];
        const sub = `${d.profil.nama} | ${r.dari} s.d. ${r.sampai}`;
        return (
          <>
            <Judul>Riwayat Saya</Judul>
            <Rentang {...r} onChange={setRange} />
            <div className="mb-4 grid grid-cols-3 gap-2 md:grid-cols-6">
              <Stat label="Hadir" nilai={ringkas.hadir} /><Stat label="Izin" nilai={ringkas.izin} /><Stat label="Sakit" nilai={ringkas.sakit} />
              <Stat label="Alpa" nilai={ringkas.alpa} /><Stat label="Tanpa keterangan" nilai={ringkas.tanpaKeterangan} />
              <Stat label="Jurnal terisi" nilai={`${sesi.filter((s) => s.terisi).length}/${sesi.length}`} />
            </div>
            <Card title="Kehadiran" actions={<Ekspor nama="riwayat-kehadiran" judul="Riwayat Kehadiran" subjudul={sub} columns={kAbsen} rows={absen} />}>
              <Table columns={kAbsen.map((c) => (c.key === 'tanggal' ? { ...c, render: (x) => fmtTanggal(x.tanggal) } : c.key === 'status' ? { ...c, render: (x) => <Badge jenis={x.kode}>{x.status}</Badge> } : c))} rows={absen} />
            </Card>
            <Card title="Jurnal" actions={<Ekspor nama="riwayat-jurnal" judul="Riwayat Jurnal" subjudul={sub} columns={kJurnal} rows={jurnal} />}>
              <Table columns={kJurnal.slice(0, 4).map((c) => (c.key === 'tanggal' ? { ...c, render: (x) => fmtTanggal(x.tanggal) } : c))} rows={jurnal} />
            </Card>
          </>
        );
      }}
    </Muat>
  );
}
