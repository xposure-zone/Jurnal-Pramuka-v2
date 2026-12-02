'use client';
import { useState } from 'react';
import { UserCheck, Users, NotebookPen, CalendarCheck } from 'lucide-react';
import { useData, Muat, Card, Table, Badge, Pesan, Empty } from '@/components/ui';
import { Sapaan, KartuAngka, LihatSemua } from '@/components/Dashboard';
import { Donat, GrafikGaris } from '@/components/Grafik';
import Avatar from '@/components/Avatar';
import { db } from '@/lib/db';
import { muatMaster, pengaturanAktif, diRentang } from '@/lib/admin';
import { jadwalBerlaku } from '@/lib/rekap';
import { PERIODE, rentangPeriode, ringkasPeriode, tren } from '@/lib/dashboard';
import { sesiAktif } from '@/lib/session';
import { fmtJam, LABEL } from '@/lib/utils';

export default function Dashboard() {
  const [periode, setPeriode] = useState('bulan');
  const state = useData(async () => {
    const g = await pengaturanAktif();
    const r = rentangPeriode(periode, g.today);
    const [m, absen, pertemuan, materi, komentar] = await Promise.all([
      muatMaster('pembina', 'rombel', 'siswa', 'jadwal', 'libur'),
      diRentang('absen_pembina', g.today, g.today),
      diRentang('pertemuan', r.dariLalu, g.today),
      db.list('materi', { order: 'dibuat_pada', asc: false }),
      db.list('komentar_materi', { order: 'dibuat_pada', asc: false }),
    ]);
    const ids = pertemuan.map((p) => p.id);
    const [jurnal, absenSiswa] = await Promise.all([db.listIn('jurnal', 'pertemuan_id', ids), db.listIn('absen_siswa', 'pertemuan_id', ids)]);
    return { ...m, g, r, periode, absen, pertemuan, jurnal, absenSiswa, materi, komentar, zona: g.zona_waktu };
  }, [periode]);

  return (
    <Muat state={state}>
      {(d) => {
        const kini = ringkasPeriode(d, d.r.dari, d.r.sampai);
        const lalu = ringkasPeriode(d, d.r.dariLalu, d.r.sampaiLalu);
        const garis = tren(d, d.r.buckets);
        const ket = PERIODE.find((p) => p.id === d.periode).ket;
        const aktif = d.pembina.filter((p) => p.aktif);
        const sesi = d.jadwal.filter((j) => jadwalBerlaku(j, d.g.today, d.libur));
        const baris = sesi.map((j) => {
          const p = d.pertemuan.find((x) => x.jadwal_id === j.id && x.tanggal === d.g.today);
          return {
            id: j.id, jam: `${j.jam_mulai.slice(0, 5)}-${j.jam_selesai.slice(0, 5)}`, rombel: d.rombelMap.get(j.rombel_id)?.nama,
            pembina: d.pembinaMap.get(j.pembina_id)?.nama, a: d.absen.find((x) => x.pembina_id === j.pembina_id),
            jurnal: !!p && d.jurnal.some((x) => x.pertemuan_id === p.id),
          };
        });
        return (
          <>
            <Sapaan nama={sesiAktif()?.nama || 'Admin'} today={d.g.today} zona={d.zona} periode={periode} onPeriode={setPeriode} />
            {d.g.latitude == null && <Pesan pesan={{ ok: false, teks: 'Titik lokasi ceklok belum diatur. Buka menu Pengaturan.' }} />}
            <div className={`transition-opacity ${state.loading ? 'opacity-60' : ''}`}>
              <div className="mb-4 grid gap-4 xl:grid-cols-2">
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <KartuAngka icon={UserCheck} warna="gold" nilai={`${d.absen.filter((a) => a.status === 'hadir').length}/${aktif.length}`} label="Pembina hadir" tag="Dari ceklok" ket="Hari ini" />
                  <KartuAngka icon={Users} warna="hijau" nilai={d.siswa.filter((s) => s.aktif).length} label="Siswa aktif" tag={`${d.rombel.filter((r) => r.aktif).length} rombel`} ket="Saat ini" />
                  <KartuAngka icon={NotebookPen} warna="biru" nilai={kini.jurnalTerisi} label="Jurnal terisi" selisih={kini.jurnalTerisi - lalu.jurnalTerisi} ket={ket} />
                  <KartuAngka icon={CalendarCheck} warna="cokelat" nilai={kini.latihan} label="Latihan berpresensi" selisih={kini.latihan - lalu.latihan} ket={ket} />
                </div>
                <Card title="Presensi siswa" className="!mb-0"><Donat data={kini.komposisi} /></Card>
              </div>
              <div className="grid gap-x-4 lg:grid-cols-3">
                <Card title="Tren latihan" className="min-w-0 lg:col-span-2">
                  <p className="-mt-2 mb-3 text-xs text-muted">{ket}</p>
                  <GrafikGaris label={garis.label} seri={[{ nama: 'Kehadiran siswa', data: garis.hadir, warna: 'var(--seri-1)' }, { nama: 'Jurnal terisi', data: garis.jurnal, warna: 'var(--seri-2)', putus: true }]} />
                </Card>
                <div>
                  <div className="card mb-4 p-4">
                    <div className="text-xs text-muted">Pembina aktif</div>
                    <div className="text-[22px] font-semibold text-heading">{aktif.length} orang</div>
                    <div className="mt-2 flex -space-x-2">
                      {aktif.slice(0, 5).map((p) => <Avatar key={p.id} nama={p.nama} className="h-8 w-8 text-[11px]" />)}
                      {aktif.length > 5 && <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-pramuka-100 text-[11px] font-semibold ring-2 ring-white">+{aktif.length - 5}</span>}
                    </div>
                    <LihatSemua href="/admin/pembina" />
                  </div>
                  <div className="card mb-4 p-4">
                    <div className="text-xs text-muted">Materi dan komentar</div>
                    <div className="text-[22px] font-semibold text-heading">{d.materi.length} materi</div>
                    {!d.materi.length && <Empty />}
                    {d.materi[0] && <p className="truncate text-sm">Terbaru: {d.materi[0].judul}</p>}
                    {d.komentar[0] && <p className="mt-1 line-clamp-2 text-xs text-muted">{(d.komentar[0].pembina_id ? d.pembinaMap.get(d.komentar[0].pembina_id)?.nama : 'Admin') || 'Pengguna'}: “{d.komentar[0].isi}”</p>}
                    <LihatSemua href="/admin/materi" />
                  </div>
                </div>
              </div>
              <Card title="Jadwal hari ini">
                <Table
                  kosong="Tidak ada jadwal latihan hari ini"
                  rows={baris}
                  columns={[
                    { key: 'jam', label: 'Jam' }, { key: 'rombel', label: 'Rombel' }, { key: 'pembina', label: 'Pembina' },
                    { key: 'a', label: 'Ceklok', render: (b) => (b.a ? <Badge jenis={b.a.status}>{LABEL[b.a.status]} {b.a.jam_datang ? fmtJam(b.a.jam_datang, d.zona) : ''}</Badge> : <Badge>Belum</Badge>) },
                    { key: 'jurnal', label: 'Jurnal', render: (b) => <Badge jenis={b.jurnal ? 'ok' : 'netral'}>{b.jurnal ? 'Terisi' : 'Belum'}</Badge> },
                  ]}
                />
                <LihatSemua href="/admin/rekap-jurnal" teks="Lihat rekap jurnal" />
              </Card>
            </div>
          </>
        );
      }}
    </Muat>
  );
}
