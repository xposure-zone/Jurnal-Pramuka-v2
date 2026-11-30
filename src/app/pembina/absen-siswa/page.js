'use client';
import { useState } from 'react';
import { CheckCheck } from 'lucide-react';
import usePembina from '@/components/usePembina';
import PilihSesi from '@/components/PilihSesi';
import { Muat, Card, Judul, Pesan, Empty, useAksi } from '@/components/ui';
import { pembinaApi } from '@/lib/pembinaApi';
import { urutNama } from '@/lib/utils';
import TabelAbsen from '@/components/TabelAbsen';

function FormAbsen({ data, jadwal, tanggal, reload }) {
  const pertemuan = data.pertemuan.find((p) => p.jadwal_id === jadwal.id && p.tanggal === tanggal);
  const lama = new Map(data.absen_siswa.filter((a) => a.pertemuan_id === pertemuan?.id).map((a) => [a.siswa_id, a]));
  const siswa = urutNama(data.siswa.filter((s) => (s.rombel_id === jadwal.rombel_id && s.aktif) || lama.has(s.id)));
  const [isi, setIsi] = useState(() => Object.fromEntries(siswa.map((s) => [s.id, { status: lama.get(s.id)?.status || '', keterangan: lama.get(s.id)?.keterangan || '' }])));
  const { busy, pesan, jalankan } = useAksi();
  const ubah = (id, patch) => setIsi((v) => ({ ...v, [id]: { ...v[id], ...patch } }));
  const sisa = siswa.filter((s) => !isi[s.id]?.status).length;

  const simpan = () => jalankan(async () => {
    await pembinaApi('pembina_simpan_absen', {
      p_jadwal: jadwal.id, p_tanggal: tanggal,
      p_data: siswa.map((s) => ({ siswa_id: s.id, status: isi[s.id].status, keterangan: isi[s.id].keterangan })),
    });
    await reload();
  }, 'Presensi siswa tersimpan.');

  if (!siswa.length) return <Card><Empty teks="Belum ada data siswa di rombel ini" /></Card>;
  return (
    <Card
      title={`${data.rombelMap.get(jadwal.rombel_id)?.nama}: ${siswa.length} siswa`}
      actions={<button type="button" className="btn-soft" onClick={() => setIsi((v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, { ...x, status: 'hadir' }])))}><CheckCheck size={16} /> Hadir Semua</button>}
    >
      <TabelAbsen siswa={siswa} isi={isi} onUbah={ubah} />
      <div className="mt-3">
        <Pesan pesan={pesan} />
        <button type="button" className="btn-primary w-full" disabled={busy || sisa > 0} onClick={simpan}>
          {busy ? 'Menyimpan...' : sisa ? `${sisa} siswa belum ditandai` : 'Simpan presensi'}
        </button>
      </div>
    </Card>
  );
}

export default function AbsenSiswa() {
  const state = usePembina();
  const [pilih, setPilih] = useState({ tanggal: '', jadwalId: '' });
  return (
    <Muat state={state}>
      {(d) => {
        const tanggal = pilih.tanggal || d.today;
        const jadwal = d.jadwal.find((j) => j.id === pilih.jadwalId);
        return (
          <>
            <Judul sub="Presensi dicatat per kelas / rombel">Absen Siswa</Judul>
            <Card><PilihSesi data={d} tanggal={tanggal} jadwalId={pilih.jadwalId} onChange={(t, j) => setPilih({ tanggal: t, jadwalId: j })} /></Card>
            {jadwal && <FormAbsen key={`${jadwal.id}${tanggal}`} data={d} jadwal={jadwal} tanggal={tanggal} reload={state.reload} />}
          </>
        );
      }}
    </Muat>
  );
}
