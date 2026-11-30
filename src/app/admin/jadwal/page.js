'use client';
import { useData, Muat, Judul } from '@/components/ui';
import CrudCard from '@/components/CrudCard';
import { db } from '@/lib/db';
import { muatMaster, labelRombel } from '@/lib/admin';
import { HARI, fmtTanggal } from '@/lib/utils';

export default function Jadwal() {
  const state = useData(() => muatMaster('jadwal', 'libur', 'pembina', 'rombel'));
  return (
    <>
      <Judul sub="Jadwal menentukan rombel yang bisa diakses pembina dan dasar rekap jurnal">Jadwal & Libur</Judul>
      <Muat state={state}>
        {(d) => {
          const opsiRombel = d.rombel.map((r) => ({ value: r.id, label: labelRombel(r) }));
          const simpanJadwal = (f) => {
            if (f.jam_selesai <= f.jam_mulai) throw new Error('Jam selesai harus setelah jam mulai.');
            if (f.berlaku_sampai && f.berlaku_sampai < f.berlaku_mulai) throw new Error('Tanggal akhir sebelum tanggal mulai.');
            const row = { pembina_id: f.pembina_id, rombel_id: f.rombel_id, hari: Number(f.hari), jam_mulai: f.jam_mulai, jam_selesai: f.jam_selesai, berlaku_mulai: f.berlaku_mulai, berlaku_sampai: f.berlaku_sampai || null };
            return f.id ? db.update('jadwal', f.id, row) : db.insert('jadwal', row);
          };
          return (
            <>
              <p className="card mb-4 p-3 text-sm text-body">Bila pembina, rombel, atau hari berganti, jangan ubah jadwal lama. Isi <strong>Berlaku sampai</strong> pada jadwal lama, lalu buat jadwal baru agar rekap lama tetap benar.</p>
              <CrudCard
                title="Jadwal latihan"
                rows={d.jadwal.map((j) => ({ ...j, jam_mulai: j.jam_mulai.slice(0, 5), jam_selesai: j.jam_selesai.slice(0, 5), pembina: d.pembinaMap.get(j.pembina_id)?.nama, rombel: d.rombelMap.get(j.rombel_id)?.nama })).sort((a, b) => a.hari - b.hari || a.jam_mulai.localeCompare(b.jam_mulai))}
                cari={['pembina', 'rombel']}
                columns={[
                  { key: 'hari', label: 'Hari', render: (r) => HARI[r.hari] },
                  { key: 'jam', label: 'Jam', render: (r) => `${r.jam_mulai}-${r.jam_selesai}` },
                  { key: 'rombel', label: 'Rombel' }, { key: 'pembina', label: 'Pembina' },
                  { key: 'berlaku', label: 'Berlaku', render: (r) => `${r.berlaku_mulai} s.d. ${r.berlaku_sampai || 'seterusnya'}` },
                ]}
                baru={{ pembina_id: '', rombel_id: '', hari: '', jam_mulai: '14:00', jam_selesai: '16:00', berlaku_mulai: d.g.today, berlaku_sampai: '' }}
                fields={[
                  { key: 'pembina_id', label: 'Pembina', type: 'select', required: true, options: d.pembina.map((p) => ({ value: p.id, label: p.nama })) },
                  { key: 'rombel_id', label: 'Rombel', type: 'select', required: true, options: opsiRombel },
                  { key: 'hari', label: 'Hari', type: 'select', required: true, options: HARI.slice(1).map((h, i) => ({ value: i + 1, label: h })) },
                  { key: 'jam_mulai', label: 'Jam mulai', type: 'time', required: true },
                  { key: 'jam_selesai', label: 'Jam selesai', type: 'time', required: true },
                  { key: 'berlaku_mulai', label: 'Berlaku mulai', type: 'date', required: true },
                  { key: 'berlaku_sampai', label: 'Berlaku sampai (opsional)', type: 'date' },
                ]}
                simpan={async (f) => simpanJadwal(f)}
                hapus={(r) => db.remove('jadwal', r.id)}
                onDone={state.reload}
              />
              <CrudCard
                title="Hari libur / latihan batal"
                rows={[...d.libur].sort((a, b) => b.tanggal.localeCompare(a.tanggal))}
                columns={[
                  { key: 'tanggal', label: 'Tanggal', render: (r) => fmtTanggal(r.tanggal) },
                  { key: 'rombel_id', label: 'Rombel', render: (r) => (r.rombel_id ? d.rombelMap.get(r.rombel_id)?.nama : 'Semua rombel') },
                  { key: 'keterangan', label: 'Keterangan' },
                ]}
                baru={{ tanggal: d.g.today, rombel_id: '', keterangan: '' }}
                fields={[
                  { key: 'tanggal', label: 'Tanggal', type: 'date', required: true },
                  { key: 'rombel_id', label: 'Rombel', type: 'select', kosong: 'Semua rombel', options: opsiRombel },
                  { key: 'keterangan', label: 'Keterangan', required: true },
                ]}
                simpan={(f) => {
                  const row = { tanggal: f.tanggal, rombel_id: f.rombel_id || null, keterangan: f.keterangan };
                  return f.id ? db.update('libur', f.id, row) : db.insert('libur', row);
                }}
                hapus={(r) => db.remove('libur', r.id)}
                onDone={state.reload}
              />
            </>
          );
        }}
      </Muat>
    </>
  );
}
