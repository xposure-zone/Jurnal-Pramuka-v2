'use client';
import { useData, Muat, Judul, Badge } from '@/components/ui';
import CrudCard from '@/components/CrudCard';
import ImportModal from '@/components/ImportModal';
import Ekspor from '@/components/Ekspor';
import { db } from '@/lib/db';
import { ya } from '@/lib/admin';
import { urutNama } from '@/lib/utils';

const kolom = [{ key: 'username', label: 'Username' }, { key: 'nama', label: 'Nama' }, { key: 'no_hp', label: 'No HP' }];

export default function DataPembina() {
  const state = useData(async () => urutNama(await db.list('pembina')));
  return (
    <>
      <Judul sub="Akun pembina untuk masuk ke aplikasi">Data Pembina</Judul>
      <Muat state={state}>
        {(rows) => (
          <CrudCard
            title={`${rows.length} pembina`}
            rows={rows}
            cari={['nama', 'username']}
            columns={[...kolom, { key: 'aktif', label: 'Status', render: (r) => <Badge jenis={r.aktif ? 'ok' : 'netral'}>{r.aktif ? 'Aktif' : 'Nonaktif'}</Badge> }]}
            baru={{ username: '', nama: '', no_hp: '', password: '', aktif: true }}
            fields={[
              { key: 'nama', label: 'Nama lengkap', required: true },
              { key: 'username', label: 'Username (minimal 3 karakter, tanpa spasi dan @)', required: true },
              { key: 'password', label: 'Password (minimal 8; kosongkan bila tidak direset)', type: 'password', required: (f) => !f.id },
              { key: 'no_hp', label: 'No HP' },
              { key: 'aktif', label: 'Aktif', type: 'checkbox' },
            ]}
            simpan={(f) => db.simpanPembina(f)}
            hapus={(r) => db.remove('pembina', r.id)}
            onDone={state.reload}
            tools={(
              <>
                <ImportModal
                  judul="Impor akun pembina"
                  namaTemplate="template-pembina"
                  catatan="Hanya menambah akun baru. Username yang sudah ada akan ditolak. Hapus baris contoh sebelum mengisi. Hapus file setelah impor karena berisi password."
                  columns={[...kolom.map((c) => ({ ...c, opsional: c.key === 'no_hp' })), { key: 'password', label: 'Password', rahasia: true }]}
                  contoh={[]}
                  validasi={(data) => {
                    const ada = new Set(rows.map((r) => r.username));
                    return data.map((r) => {
                      const u = r.username.toLowerCase();
                      let e = '';
                      if (u.length < 3 || !r.nama) e = 'Nama wajib dan username minimal 3 karakter';
                      else if (/[@\s]/.test(u)) e = 'Username tidak boleh memakai spasi atau @';
                      else if (r.password.length < 8) e = 'Password minimal 8 karakter';
                      else if (ada.has(u)) e = 'Username sudah dipakai / ganda';
                      ada.add(u);
                      return { ...r, __error: e, __data: { username: u, nama: r.nama, no_hp: r.no_hp, password: r.password, aktif: true } };
                    });
                  }}
                  simpan={async (data) => { for (const p of data) await db.simpanPembina(p); }}
                  onDone={state.reload}
                />
                <Ekspor nama="data-pembina" judul="Data Pembina" pdf={false} columns={[...kolom, { key: 'status', label: 'Aktif' }]} rows={rows.map((r) => ({ ...r, status: ya(r.aktif) }))} />
              </>
            )}
          />
        )}
      </Muat>
    </>
  );
}
