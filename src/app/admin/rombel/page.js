'use client';
import { useData, Muat, Judul, Badge } from '@/components/ui';
import CrudCard from '@/components/CrudCard';
import ImportModal from '@/components/ImportModal';
import Ekspor from '@/components/Ekspor';
import { db } from '@/lib/db';
import { muatMaster, ya, bacaYa } from '@/lib/admin';

const kolom = [{ key: 'nama', label: 'Nama Rombel' }, { key: 'tingkat', label: 'Tingkat' }, { key: 'tahun_ajaran', label: 'Tahun Ajaran' }];
const bersih = (f) => ({ nama: f.nama.trim(), tingkat: f.tingkat || null, tahun_ajaran: f.tahun_ajaran.trim(), aktif: !!f.aktif });

export default function DataRombel() {
  const state = useData(() => muatMaster('rombel', 'siswa'));
  return (
    <>
      <Judul sub="Kelas / rombongan belajar">Data Rombel</Judul>
      <Muat state={state}>
        {(d) => (
          <CrudCard
            title={`${d.rombel.length} rombel`}
            rows={d.rombel.map((r) => ({ ...r, jumlah: d.siswa.filter((s) => s.rombel_id === r.id && s.aktif).length }))}
            cari={['nama', 'tingkat', 'tahun_ajaran']}
            columns={[...kolom, { key: 'jumlah', label: 'Siswa' }, { key: 'aktif', label: 'Status', render: (r) => <Badge jenis={r.aktif ? 'ok' : 'netral'}>{r.aktif ? 'Aktif' : 'Nonaktif'}</Badge> }]}
            baru={{ nama: '', tingkat: '', tahun_ajaran: d.g.tahun_ajaran, aktif: true }}
            fields={[
              { key: 'nama', label: 'Nama rombel (mis. VII-A)', required: true },
              { key: 'tingkat', label: 'Tingkat' },
              { key: 'tahun_ajaran', label: 'Tahun ajaran', required: true, placeholder: '2026/2027' },
              { key: 'aktif', label: 'Aktif', type: 'checkbox' },
            ]}
            simpan={(f) => (f.id ? db.update('rombel', f.id, bersih(f)) : db.insert('rombel', bersih(f)))}
            hapus={(r) => db.remove('rombel', r.id)}
            onDone={state.reload}
            tools={(
              <>
                <ImportModal
                  judul="Impor rombel"
                  namaTemplate="template-rombel"
                  catatan="Rombel dengan nama dan tahun ajaran yang sama akan diperbarui."
                  columns={[...kolom.map((c) => ({ ...c, opsional: c.key === 'tingkat' })), { key: 'aktif', label: 'Aktif', opsional: true }]}
                  contoh={[]}
                  validasi={(data) => {
                    const ada = new Set();
                    return data.map((r) => {
                      const k = `${r.nama}|${r.tahun_ajaran}`;
                      const e = !r.nama || !r.tahun_ajaran ? 'Nama dan tahun ajaran wajib' : ada.has(k) ? 'Baris ganda' : '';
                      ada.add(k);
                      return { ...r, __error: e, __data: bersih({ ...r, aktif: bacaYa(r.aktif) }) };
                    });
                  }}
                  simpan={(data) => db.upsert('rombel', data, 'nama,tahun_ajaran')}
                  onDone={state.reload}
                />
                <Ekspor nama="data-rombel" judul="Data Rombel" pdf={false} columns={[...kolom, { key: 'status', label: 'Aktif' }]} rows={d.rombel.map((r) => ({ ...r, status: ya(r.aktif) }))} />
              </>
            )}
          />
        )}
      </Muat>
    </>
  );
}
