'use client';
import { useState } from 'react';
import { useData, Muat, Judul, Badge, Field } from '@/components/ui';
import CrudCard from '@/components/CrudCard';
import ImportModal from '@/components/ImportModal';
import Ekspor from '@/components/Ekspor';
import { db } from '@/lib/db';
import { muatMaster, labelRombel, ya, bacaYa } from '@/lib/admin';

const dasar = [{ key: 'nis', label: 'NIS', teks: true }, { key: 'nama', label: 'Nama' }, { key: 'jenis_kelamin', label: 'Jenis Kelamin' }];
const kolomFile = [...dasar, { key: 'rombel', label: 'Rombel' }, { key: 'tahun_ajaran', label: 'Tahun Ajaran' }, { key: 'aktif', label: 'Aktif', opsional: true }];
const bersih = (f) => ({ nis: String(f.nis).trim(), nama: f.nama.trim(), jenis_kelamin: f.jenis_kelamin, rombel_id: f.rombel_id, aktif: !!f.aktif });

export default function DataSiswa() {
  const state = useData(() => muatMaster('siswa', 'rombel'));
  const [filter, setFilter] = useState('');
  return (
    <>
      <Judul sub="Siswa dikelompokkan per kelas / rombel">Data Siswa</Judul>
      <Muat state={state}>
        {(d) => {
          const rows = d.siswa.filter((s) => !filter || s.rombel_id === filter).map((s) => {
            const r = d.rombelMap.get(s.rombel_id);
            return { ...s, rombel: r?.nama || '-', tahun_ajaran: r?.tahun_ajaran || '-' };
          });
          return (
            <>
              <div className="card mb-4 p-3">
                <Field label="Filter rombel">
                  <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="">Semua rombel</option>
                    {d.rombel.map((r) => <option key={r.id} value={r.id}>{labelRombel(r)}</option>)}
                  </select>
                </Field>
              </div>
              <CrudCard
                title={`${rows.length} siswa`}
                rows={rows}
                cari={['nama', 'nis']}
                columns={[...dasar.map((c) => (c.key === 'jenis_kelamin' ? { ...c, label: 'L/P' } : c)), { key: 'rombel', label: 'Rombel' }, { key: 'aktif', label: 'Status', render: (r) => <Badge jenis={r.aktif ? 'ok' : 'netral'}>{r.aktif ? 'Aktif' : 'Nonaktif'}</Badge> }]}
                baru={{ nis: '', nama: '', jenis_kelamin: '', rombel_id: filter, aktif: true }}
                fields={[
                  { key: 'nis', label: 'NIS', required: true },
                  { key: 'nama', label: 'Nama', required: true },
                  { key: 'jenis_kelamin', label: 'Jenis kelamin', type: 'select', required: true, options: [{ value: 'L', label: 'Laki-laki' }, { value: 'P', label: 'Perempuan' }] },
                  { key: 'rombel_id', label: 'Rombel', type: 'select', required: true, options: d.rombel.map((r) => ({ value: r.id, label: labelRombel(r) })) },
                  { key: 'aktif', label: 'Aktif', type: 'checkbox' },
                ]}
                simpan={(f) => (f.id ? db.update('siswa', f.id, bersih(f)) : db.insert('siswa', bersih(f)))}
                hapus={(r) => db.remove('siswa', r.id)}
                onDone={state.reload}
                tools={(
                  <>
                    <ImportModal
                      judul="Impor siswa"
                      namaTemplate="template-siswa"
                      catatan="Rombel harus sudah ada. NIS yang sudah terdaftar akan diperbarui (berguna untuk naik kelas). Isi Jenis Kelamin dengan L atau P."
                      columns={kolomFile}
                      contoh={[]}
                      validasi={(data) => {
                        const rombel = new Map(d.rombel.map((r) => [`${r.nama.toLowerCase()}|${r.tahun_ajaran}`, r.id]));
                        const ada = new Set();
                        return data.map((r) => {
                          const id = rombel.get(`${r.rombel.toLowerCase()}|${r.tahun_ajaran}`);
                          const jk = r.jenis_kelamin.toUpperCase();
                          let e = '';
                          if (!r.nis || !r.nama) e = 'NIS dan nama wajib';
                          else if (!['L', 'P'].includes(jk)) e = 'Jenis kelamin harus L atau P';
                          else if (!id) e = 'Rombel / tahun ajaran tidak ditemukan';
                          else if (ada.has(r.nis)) e = 'NIS ganda di file';
                          ada.add(r.nis);
                          return { ...r, __error: e, __data: e ? null : bersih({ ...r, jenis_kelamin: jk, rombel_id: id, aktif: bacaYa(r.aktif) }) };
                        });
                      }}
                      simpan={(data) => db.upsert('siswa', data, 'nis')}
                      onDone={state.reload}
                    />
                    <Ekspor nama="data-siswa" judul="Data Siswa" pdf={false} columns={kolomFile} rows={rows.map((r) => ({ ...r, aktif: ya(r.aktif) }))} />
                  </>
                )}
              />
            </>
          );
        }}
      </Muat>
    </>
  );
}
