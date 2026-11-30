'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MapPin, Users, NotebookPen, BookOpen, UserCheck, FileClock, CalendarOff, LogIn } from 'lucide-react';
import usePembina from '@/components/usePembina';
import { useData, Muat, Card, Badge, Empty } from '@/components/ui';
import { Sapaan, KartuAngka, LihatSemua } from '@/components/Dashboard';
import { Donat, GrafikGaris } from '@/components/Grafik';
import { pembinaApi } from '@/lib/pembinaApi';
import { statusJurnal, jadwalBerlaku } from '@/lib/rekap';
import { statusCeklok, keMenit } from '@/lib/jendela';
import { PERIODE, rentangPeriode, ringkasPeriode, tren } from '@/lib/dashboard';
import { fmtTanggal, fmtJam, jamSekarang, tambahHari, LABEL } from '@/lib/utils';

const PINTASAN = [
  { href: '/pembina/ceklok', label: 'Ceklok', icon: MapPin, warna: 'bg-pramuka-700 text-white' },
  { href: '/pembina/absen-siswa', label: 'Absen', icon: Users, warna: 'bg-[#2e7d32] text-white' },
  { href: '/pembina/jurnal', label: 'Jurnal', icon: NotebookPen, warna: 'bg-gold text-heading' },
  { href: '/pembina/materi', label: 'Materi', icon: BookOpen, warna: 'bg-[#1d6fa5] text-white' },
];

function jadwalBerikut(d) {
  const jam = jamSekarang(d.zona);
  for (let i = 0; i <= 14; i++) {
    const tanggal = tambahHari(d.today, i);
    const j = d.jadwal
      .filter((x) => jadwalBerlaku(x, tanggal, d.libur) && (i > 0 || x.jam_selesai.slice(0, 5) > jam))
      .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai))[0];
    if (j) return { tanggal, j };
  }
  return null;
}

export default function Beranda() {
  const state = usePembina();
  const materi = useData(() => pembinaApi('pembina_materi'));
  const [periode, setPeriode] = useState('bulan');
  return (
    <Muat state={state}>
      {(d) => {
        const r = rentangPeriode(periode, d.today);
        const data = { ...d, absenSiswa: d.absen_siswa };
        const kini = ringkasPeriode(data, r.dari, r.sampai);
        const lalu = ringkasPeriode(data, r.dariLalu, r.sampaiLalu);
        const garis = tren(data, r.buckets);
        const ket = PERIODE.find((p) => p.id === periode).ket;
        const hitung = (dari, sampai, status) => d.absen_pembina.filter((a) => a.tanggal >= dari && a.tanggal <= sampai && status.includes(a.status)).length;
        const hadir = hitung(r.dari, r.sampai, ['hadir']);
        const izin = hitung(r.dari, r.sampai, ['izin', 'sakit']);
        const absen = d.absen_pembina.find((a) => a.tanggal === d.today);
        const hariIniJadwal = d.jadwal.filter((j) => jadwalBerlaku(j, d.today, d.libur));
        const belum = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, tambahHari(d.today, -30), d.today, d.zona).filter((s) => !s.terisi).reverse();
        const berikut = jadwalBerikut(d);
        const w = statusCeklok(d, d.today, keMenit(jamSekarang(d.zona)));
        const bisaCeklok = absen ? !!absen.jam_datang && !absen.jam_pulang && !!w.pulang?.boleh : !!w.datang?.boleh;
        return (
          <>
            <section className="mb-4 rounded-2xl bg-pramuka-700 p-4 text-white shadow-sm md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-white/75">Ceklok hari ini • {fmtTanggal(d.today)}</div>
                  <div className="text-lg font-semibold">
                    {!absen ? (!w.jadwal.length ? 'Tidak ada jadwal hari ini' : w.datang.boleh ? 'Ceklok datang sudah dibuka' : w.datang.lewat ? 'Waktu ceklok sudah lewat' : `Ceklok dibuka pukul ${w.datang.teks}`) : absen.status !== 'hadir' ? `Tercatat ${LABEL[absen.status].toLowerCase()}` : `Datang ${fmtJam(absen.jam_datang, d.zona)} • Pulang ${fmtJam(absen.jam_pulang, d.zona)}`}
                  </div>
                </div>
                <Link href="/pembina/ceklok" className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-heading shadow-sm transition active:scale-95 md:w-auto">
                  <LogIn size={18} />{!bisaCeklok ? 'Lihat ceklok' : absen ? 'Ceklok pulang' : 'Ceklok sekarang'}
                </Link>
              </div>
            </section>
            <nav aria-label="Pintasan" className="card mb-4 grid grid-cols-4 gap-2 p-3 md:hidden">
              {PINTASAN.map(({ href, label, icon: Icon, warna }) => (
                <Link key={href} href={href} className="flex flex-col items-center gap-1 text-xs font-medium text-body">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${warna}`}><Icon size={21} /></span>{label}
                </Link>
              ))}
            </nav>
            <Sapaan nama={d.profil.nama} today={d.today} zona={d.zona} periode={periode} onPeriode={setPeriode} />
            <div className="mb-4 grid gap-4 xl:grid-cols-2">
              <div className="grid grid-cols-2 gap-3 md:gap-4">
                <KartuAngka icon={UserCheck} warna="hijau" nilai={hadir} label="Hari hadir" selisih={hadir - hitung(r.dariLalu, r.sampaiLalu, ['hadir'])} ket={ket} />
                <KartuAngka icon={CalendarOff} warna="biru" nilai={izin} label="Izin dan sakit" selisih={izin - hitung(r.dariLalu, r.sampaiLalu, ['izin', 'sakit'])} naikBuruk ket={ket} />
                <KartuAngka icon={NotebookPen} warna="gold" nilai={kini.jurnalTerisi} label="Jurnal terisi" selisih={kini.jurnalTerisi - lalu.jurnalTerisi} ket={ket} />
                <KartuAngka icon={FileClock} warna="merah" nilai={kini.jurnalTertunda} label="Jurnal tertunda" selisih={kini.jurnalTertunda - lalu.jurnalTertunda} naikBuruk ket={ket} />
              </div>
              <Card title="Presensi siswa yang diajar" className="!mb-0"><Donat data={kini.komposisi} /></Card>
            </div>
            <div className="grid gap-x-4 lg:grid-cols-3">
              <Card title="Tren kehadiran siswa" className="min-w-0 lg:col-span-2">
                <p className="-mt-2 mb-3 text-xs text-muted">{ket}</p>
                <GrafikGaris label={garis.label} seri={[{ nama: 'Kehadiran siswa', data: garis.hadir, warna: '#7a4a21' }]} />
              </Card>
              <div>
                <div className="card mb-4 p-4">
                  <div className="text-xs text-muted">Jadwal berikutnya</div>
                  {berikut ? (
                    <>
                      <div className="text-[22px] font-semibold text-heading">{d.rombelMap.get(berikut.j.rombel_id)?.nama}</div>
                      <p className="text-sm">{fmtTanggal(berikut.tanggal)}, {berikut.j.jam_mulai.slice(0, 5)}-{berikut.j.jam_selesai.slice(0, 5)}</p>
                    </>
                  ) : <Empty teks="Belum ada jadwal 14 hari ke depan" />}
                  <LihatSemua href="/pembina/absen-siswa" teks="Buka absen siswa" />
                </div>
                <div className="card mb-4 p-4">
                  <div className="mb-1 text-xs text-muted">Materi terbaru</div>
                  <Muat state={materi}>
                    {(m) => (m.materi.length ? m.materi.slice(0, 3).map((x) => <div key={x.id} className="truncate py-1 text-sm font-medium text-heading">{x.judul}</div>) : <Empty />)}
                  </Muat>
                  <LihatSemua href="/pembina/materi" />
                </div>
              </div>
            </div>
            <div className="grid gap-x-4 lg:grid-cols-2">
              <Card title="Jadwal hari ini">
                {hariIniJadwal.length ? hariIniJadwal.map((j) => (
                  <div key={j.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                    <span><strong>{d.rombelMap.get(j.rombel_id)?.nama}</strong> {j.jam_mulai.slice(0, 5)}-{j.jam_selesai.slice(0, 5)}</span>
                    <Link className="font-semibold text-pramuka-700" href="/pembina/absen-siswa">Isi absen</Link>
                  </div>
                )) : <Empty teks="Tidak ada jadwal latihan hari ini" />}
              </Card>
              <Card title="Jurnal belum diisi" actions={<Badge jenis={belum.length ? 'belum' : 'ok'}>{belum.length} (30 hari)</Badge>}>
                {belum.length ? belum.slice(0, 5).map((s) => (
                  <div key={`${s.jadwal.id}${s.tanggal}`} className="py-1 text-sm">{fmtTanggal(s.tanggal)}: {d.rombelMap.get(s.jadwal.rombel_id)?.nama}</div>
                )) : <Empty teks="Tidak ada jurnal yang tertunda" />}
                <LihatSemua href="/pembina/jurnal" teks="Isi jurnal" />
              </Card>
            </div>
          </>
        );
      }}
    </Muat>
  );
}
