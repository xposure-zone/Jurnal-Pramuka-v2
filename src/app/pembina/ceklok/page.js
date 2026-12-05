'use client';
import { useEffect, useState } from 'react';
import { LogIn, LogOut, MapPin } from 'lucide-react';
import usePembina from '@/components/usePembina';
import { Muat, Card, Judul, Badge, Field, Pesan, useAksi } from '@/components/ui';
import { pembinaApi } from '@/lib/pembinaApi';
import { fmtTanggal, fmtJam, jamSekarang, LABEL } from '@/lib/utils';
import { statusCeklok, keMenit } from '@/lib/jendela';

function lokasiGps() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Perangkat tidak mendukung GPS.')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy }),
      (e) => reject(new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi di browser.' : 'Lokasi belum didapat. Pastikan GPS aktif lalu coba lagi.')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  });
}

export default function Ceklok() {
  const state = usePembina();
  const { busy, pesan, jalankan } = useAksi();
  const [posisi, setPosisi] = useState(null);
  const [simulasi, setSimulasi] = useState('dalam');
  // jam diperbarui berkala agar tombol aktif/nonaktif tanpa memuat ulang
  const [, setDetak] = useState(0);
  const [waktuSimulasi, setWaktuSimulasi] = useState('asli');
  useEffect(() => {
    const t = setInterval(() => setDetak((n) => n + 1), 15000);
    return () => clearInterval(t);
  }, []);
  const [izin, setIzin] = useState({ tanggal: '', status: 'izin', keterangan: '' });

  return (
    <Muat state={state}>
      {(d) => {
        const g = d.pengaturan;
        const absen = d.absen_pembina.find((a) => a.tanggal === d.today);
        let menit = keMenit(jamSekarang(d.zona));
        let menitTiruan = null;
        if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true' && waktuSimulasi !== 'asli') {
          const awal = statusCeklok(d, d.today, 0).jadwal;
          if (awal.length) {
            menitTiruan = waktuSimulasi === 'mulai'
              ? keMenit(awal[0].jam_mulai)
              : Math.max(...awal.map((j) => keMenit(j.jam_selesai)));
            menit = menitTiruan;
          }
        }
        const w = statusCeklok(d, d.today, menit);
        const bolehDatang = !absen && !!w.datang?.boleh;
        const bolehPulang = !!absen?.jam_datang && !absen.jam_pulang && !!w.pulang?.boleh;
        let petunjuk;
        if (!w.jadwal.length) petunjuk = 'Tidak ada jadwal latihan untuk Anda hari ini, jadi ceklok tidak tersedia.';
        else if (absen && absen.status !== 'hadir') petunjuk = `Hari ini tercatat ${LABEL[absen.status].toLowerCase()}.`;
        else if (absen?.jam_pulang) petunjuk = 'Ceklok hari ini sudah lengkap.';
        else if (absen) petunjuk = bolehPulang ? 'Ceklok pulang sudah dibuka.' : w.pulang.lewat ? 'Waktu ceklok pulang sudah ditutup. Hubungi admin bila perlu koreksi.' : `Ceklok pulang dibuka pukul ${w.pulang.teks}.`;
        else petunjuk = bolehDatang ? 'Ceklok datang sudah dibuka.' : w.datang.lewat ? 'Waktu ceklok datang sudah lewat. Hubungi admin bila perlu koreksi.' : `Ceklok datang dibuka pukul ${w.datang.teks}.`;
        const ambilLokasi = async () => {
          let p;

          if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') {
            const { lokasiSimulasi } = await import('@/lib/previewRpc');
            p = lokasiSimulasi(simulasi);
          } else {
            p = await lokasiGps();
          }

          setPosisi(p);
          return p;
        };
        const ceklok = (jenis) => jalankan(async () => {
          if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') {
            (await import('@/lib/previewRpc')).setSimulasiMenit(menitTiruan);
          }
          const p = await ambilLokasi();
          await pembinaApi('pembina_ceklok', { p_jenis: jenis, p_lat: p.lat, p_lng: p.lng, p_akurasi: p.akurasi });
          await state.reload();
        }, `Ceklok ${jenis} berhasil.`);
        const kirimIzin = (e) => {
          e.preventDefault();
          jalankan(async () => {
            await pembinaApi('pembina_izin', { p_tanggal: izin.tanggal || d.today, p_status: izin.status, p_keterangan: izin.keterangan });
            setIzin({ tanggal: '', status: 'izin', keterangan: '' });
            await state.reload();
          }, 'Pengajuan tercatat.');
        };
        return (
          <>
            <Judul sub={fmtTanggal(d.today)}>Ceklok Kehadiran</Judul>
            <Pesan pesan={pesan} />
            <Card title="Jadwal hari ini">
              {w.jadwal.map((j) => (
                <div key={j.id} className="flex justify-between gap-2 border-b border-line py-2 text-sm last:border-0">
                  <strong className="text-heading">{d.rombelMap.get(j.rombel_id)?.nama}</strong>
                  <span>{j.jam_mulai.slice(0, 5)}-{j.jam_selesai.slice(0, 5)}</span>
                </div>
              ))}
              {w.jadwal.length > 0 && <p className="mt-2 text-xs text-muted">Ceklok datang: {w.datang.teks} • Ceklok pulang: {w.pulang.teks}</p>}
              <p role="note" className={`mt-2 rounded-xl px-3 py-2 text-sm font-medium ${bolehDatang || bolehPulang ? 'bg-[#e8f3e9] text-[#256a29]' : 'bg-pramuka-50 text-pramuka-800'}`}>{petunjuk}</p>
            </Card>
            <Card title="Status hari ini">
              {absen ? <Badge jenis={absen.status}>{LABEL[absen.status]}</Badge> : <Badge jenis="belum">Belum ceklok</Badge>}
              <div className="mt-3 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-pramuka-50 p-3"><div className="text-xs text-muted">Datang</div><div className="text-xl font-bold">{fmtJam(absen?.jam_datang, d.zona)}</div></div>
                <div className="rounded-xl bg-pramuka-50 p-3"><div className="text-xs text-muted">Pulang</div><div className="text-xl font-bold">{fmtJam(absen?.jam_pulang, d.zona)}</div></div>
              </div>
              {process.env.NEXT_PUBLIC_IS_PREVIEW === 'true' && (
                <div className="mt-3 rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3">
                  <Field label="Simulasi waktu (hanya preview)">
                    <select className="input mb-2" aria-label="Simulasi waktu" value={waktuSimulasi} onChange={(e) => setWaktuSimulasi(e.target.value)}>
                      <option value="asli">Jam asli</option>
                      <option value="mulai">Saat jadwal pertama mulai</option>
                      <option value="selesai">Saat jadwal terakhir selesai</option>
                    </select>
                  </Field>
                  <Field label="Simulasi lokasi (hanya preview)">
                    <select className="input" value={simulasi} onChange={(e) => setSimulasi(e.target.value)}>
                      <option value="dalam">Di dalam radius</option>
                      <option value="luar">Di luar radius</option>
                    </select>
                  </Field>
                </div>
              )}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button type="button" className="btn-primary !py-3" disabled={busy || !bolehDatang} onClick={() => ceklok('datang')}><LogIn size={18} /> Datang</button>
                <button type="button" className="btn-primary !py-3" disabled={busy || !bolehPulang} onClick={() => ceklok('pulang')}><LogOut size={18} /> Pulang</button>
              </div>
              <p className="mt-3 flex items-start gap-1 text-xs text-muted">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                {!g.lokasi_diatur
                  ? 'Titik lokasi belum diatur admin.'
                  : `Ceklok hanya diterima dalam radius ${g.radius_meter} m dari titik latihan.`}
                {posisi && g.lokasi_diatur &&
                  ` Lokasi berhasil diperoleh (akurasi ± ${Math.round(posisi.akurasi)} m).`}
              </p>
              {busy && <p className="mt-1 text-xs font-semibold text-pramuka-700">Memproses...</p>}
            </Card>
            <Card title="Ajukan izin atau sakit">
              <p className="mb-3 text-xs text-muted">Hanya untuk tanggal yang ada jadwal latihan Anda.</p>
              <form onSubmit={kirimIzin} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tanggal"><input type="date" className="input" min={d.today} value={izin.tanggal || d.today} onChange={(e) => setIzin({ ...izin, tanggal: e.target.value })} /></Field>
                  <Field label="Jenis">
                    <select className="input" value={izin.status} onChange={(e) => setIzin({ ...izin, status: e.target.value })}>
                      <option value="izin">Izin</option><option value="sakit">Sakit</option>
                    </select>
                  </Field>
                </div>
                <Field label="Keterangan"><textarea className="input" rows={2} required value={izin.keterangan} onChange={(e) => setIzin({ ...izin, keterangan: e.target.value })} /></Field>
                <button className="btn-soft w-full" disabled={busy}>Kirim pengajuan</button>
              </form>
            </Card>
          </>
        );
      }}
    </Muat>
  );
}
