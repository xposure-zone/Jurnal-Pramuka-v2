-- =====================================================================
-- JURNAL PEMBINA PRAMUKA - skema Supabase (PostgreSQL)
-- Jalankan seluruh isi file ini di SQL Editor Supabase.
-- Aman dijalankan ulang: tidak menghapus data dan tidak mengisi data contoh.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------- TABEL ----------------------------------
create table if not exists public.admin (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null
);
-- Peran: 'admin' (admin sekolah) atau 'superadmin' (penyedia aplikasi, hanya boleh satu akun)
alter table public.admin
  add column if not exists email text,
  add column if not exists aktif boolean not null default true,
  add column if not exists peran text not null default 'admin' check (peran in ('admin','superadmin'));
create unique index if not exists uq_satu_superadmin on public.admin ((peran)) where peran = 'superadmin';

-- Pengaturan sistem: hanya SuperAdmin yang bisa melihat dan mengubah (admin sekolah tidak)
create table if not exists public.pengaturan_sistem (
  id int primary key default 1 check (id = 1),
  pemeliharaan boolean not null default false,
  pesan_pemeliharaan text not null default 'Aplikasi sedang dalam pemeliharaan. Silakan coba lagi nanti.' check (length(pesan_pemeliharaan) <= 200),
  maks_gagal_login int not null default 5 check (maks_gagal_login between 3 and 10),
  menit_kunci int not null default 15 check (menit_kunci between 5 and 120)
);
insert into public.pengaturan_sistem (id) values (1) on conflict (id) do nothing;

create table if not exists public.pembina (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username = lower(username) and length(username) >= 3),
  password_hash text not null,
  nama text not null,
  no_hp text,
  aktif boolean not null default true,
  gagal_login int not null default 0,
  terkunci_sampai timestamptz,
  dibuat_pada timestamptz not null default now()
);

create table if not exists public.sesi_pembina (
  id uuid primary key default gen_random_uuid(),
  pembina_id uuid not null references public.pembina(id) on delete cascade,
  token_hash text not null unique,
  berlaku_sampai timestamptz not null
);

create table if not exists public.rombel (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  tingkat text,
  tahun_ajaran text not null,
  aktif boolean not null default true,
  unique (nama, tahun_ajaran)
);

create table if not exists public.siswa (
  id uuid primary key default gen_random_uuid(),
  nis text not null unique,
  nama text not null,
  jenis_kelamin text not null check (jenis_kelamin in ('L','P')),
  rombel_id uuid not null references public.rombel(id) on delete restrict,
  aktif boolean not null default true
);

-- hari: 1 = Senin ... 7 = Minggu
create table if not exists public.jadwal (
  id uuid primary key default gen_random_uuid(),
  pembina_id uuid not null references public.pembina(id) on delete restrict,
  rombel_id uuid not null references public.rombel(id) on delete restrict,
  hari int not null check (hari between 1 and 7),
  jam_mulai time not null,
  jam_selesai time not null,
  berlaku_mulai date not null default current_date,
  berlaku_sampai date,
  check (jam_selesai > jam_mulai),
  check (berlaku_sampai is null or berlaku_sampai >= berlaku_mulai)
);

-- hari libur / latihan batal (rombel_id kosong = semua rombel)
create table if not exists public.libur (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null,
  rombel_id uuid references public.rombel(id) on delete cascade,
  keterangan text not null
);

create table if not exists public.absen_pembina (
  id uuid primary key default gen_random_uuid(),
  pembina_id uuid not null references public.pembina(id) on delete restrict,
  tanggal date not null,
  jam_datang timestamptz,
  jam_pulang timestamptz,
  status text not null check (status in ('hadir','izin','sakit','alpa')),
  lat_datang double precision,
  lng_datang double precision,
  lat_pulang double precision,
  lng_pulang double precision,
  jarak_meter int,
  keterangan text,
  unique (pembina_id, tanggal)
);

create table if not exists public.pertemuan (
  id uuid primary key default gen_random_uuid(),
  jadwal_id uuid references public.jadwal(id) on delete restrict,
  rombel_id uuid not null references public.rombel(id) on delete restrict,
  pembina_id uuid references public.pembina(id) on delete restrict,
  tanggal date not null,
  unique (jadwal_id, tanggal)
);

create table if not exists public.absen_siswa (
  id uuid primary key default gen_random_uuid(),
  pertemuan_id uuid not null references public.pertemuan(id) on delete cascade,
  siswa_id uuid not null references public.siswa(id) on delete restrict,
  status text not null check (status in ('hadir','izin','sakit','alpa')),
  keterangan text,
  unique (pertemuan_id, siswa_id)
);

create table if not exists public.jurnal (
  id uuid primary key default gen_random_uuid(),
  pertemuan_id uuid not null unique references public.pertemuan(id) on delete cascade,
  materi_latihan text not null,
  kegiatan text not null,
  kendala text,
  tindak_lanjut text,
  diperbarui_pada timestamptz not null default now()
);

create table if not exists public.materi (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  deskripsi text,
  tautan text check (tautan is null or tautan ~* '^https?://'),
  file_path text,
  file_nama text,
  admin_id uuid references public.admin(id) on delete set null,
  dibuat_pada timestamptz not null default now()
);

create table if not exists public.komentar_materi (
  id uuid primary key default gen_random_uuid(),
  materi_id uuid not null references public.materi(id) on delete cascade,
  pembina_id uuid references public.pembina(id) on delete cascade,
  admin_id uuid references public.admin(id) on delete cascade,
  parent_id uuid references public.komentar_materi(id) on delete cascade,
  isi text not null check (length(trim(isi)) between 1 and 2000),
  dibuat_pada timestamptz not null default now(),
  check (num_nonnulls(pembina_id, admin_id) = 1)
);

create table if not exists public.pengaturan (
  id int primary key default 1 check (id = 1),
  nama_sekolah text not null default '',
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  radius_meter int not null default 100 check (radius_meter between 10 and 5000),
  tahun_ajaran text not null default '',
  zona_waktu text not null default 'Asia/Jakarta'
    check (zona_waktu in ('Asia/Jakarta','Asia/Makassar','Asia/Jayapura'))
);
-- Batas waktu ceklok (ditambahkan lewat ALTER agar database lama ikut diperbarui)
alter table public.pengaturan
  add column if not exists ceklok_buka_menit int not null default 30 check (ceklok_buka_menit between 0 and 240),
  add column if not exists ceklok_pulang_awal_menit int not null default 0 check (ceklok_pulang_awal_menit between 0 and 120),
  add column if not exists ceklok_batas_pulang_menit int not null default 120 check (ceklok_batas_pulang_menit between 0 and 720);

-- Satu baris konfigurasi kosong (bukan data contoh)
insert into public.pengaturan (id) values (1) on conflict (id) do nothing;

create index if not exists idx_siswa_rombel on public.siswa(rombel_id);
create index if not exists idx_pertemuan_tanggal on public.pertemuan(tanggal);
create index if not exists idx_absen_pembina_tanggal on public.absen_pembina(tanggal);
create index if not exists idx_absen_siswa_siswa on public.absen_siswa(siswa_id);

-- Balasan hanya satu tingkat dan harus pada materi yang sama
create or replace function public.cek_komentar() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from komentar_materi k
    where k.id = new.parent_id and k.materi_id = new.materi_id and k.parent_id is null
  ) then
    raise exception 'Komentar induk tidak valid';
  end if;
  return new;
end $$;
drop trigger if exists trg_cek_komentar on public.komentar_materi;
create trigger trg_cek_komentar before insert or update on public.komentar_materi
for each row execute function public.cek_komentar();

-- ------------------------- HAK AKSES & RLS ---------------------------
-- Admin sekolah hanya berlaku bila akunnya aktif dan aplikasi tidak sedang dalam pemeliharaan.
-- SuperAdmin selalu lolos selama akunnya aktif.
create or replace function public.is_superadmin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admin where id = auth.uid() and peran = 'superadmin' and aktif) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from admin a where a.id = auth.uid() and a.aktif
       and (a.peran = 'superadmin'
            or not coalesce((select pemeliharaan from pengaturan_sistem where id = 1), false))
   ) $$;

do $$
declare t text;
begin
  foreach t in array array['admin','pembina','sesi_pembina','rombel','siswa','jadwal','libur',
    'absen_pembina','pertemuan','absen_siswa','jurnal','materi','komentar_materi','pengaturan']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists admin_penuh on public.%I', t);
  end loop;
  foreach t in array array['rombel','siswa','jadwal','libur','absen_pembina','pertemuan',
    'absen_siswa','jurnal','materi','komentar_materi','pengaturan']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_penuh on public.%I for all to authenticated
      using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Admin sekolah hanya melihat barisnya sendiri; akun SuperAdmin tidak tampil bagi admin lain.
-- Hanya SuperAdmin yang boleh menambah/mengubah akun admin (bukan akun SuperAdmin).
drop policy if exists admin_diri on public.admin;
drop policy if exists sa_baca on public.admin;
drop policy if exists sa_kelola on public.admin;
grant select on public.admin to authenticated;
grant insert (id, nama, email, aktif, peran), update (nama, email, aktif) on public.admin to authenticated;
create policy admin_diri on public.admin for select to authenticated using (id = auth.uid());
create policy sa_baca on public.admin for select to authenticated using (public.is_superadmin());
create policy sa_kelola on public.admin for all to authenticated
  using (public.is_superadmin() and peran = 'admin')
  with check (public.is_superadmin() and peran = 'admin');

alter table public.pengaturan_sistem enable row level security;
revoke all on public.pengaturan_sistem from anon, authenticated;
grant select, update on public.pengaturan_sistem to authenticated;
drop policy if exists sa_penuh on public.pengaturan_sistem;
create policy sa_penuh on public.pengaturan_sistem for all to authenticated
  using (public.is_superadmin()) with check (public.is_superadmin());

-- password_hash TIDAK diberikan ke siapa pun lewat API
grant select (id, username, nama, no_hp, aktif, dibuat_pada), delete on public.pembina to authenticated;
create policy admin_penuh on public.pembina for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Pengunjung (halaman login) hanya boleh tahu nama sekolah
create or replace function public.info_publik() returns jsonb
language sql stable security definer set search_path = public as
$$ select jsonb_build_object('nama_sekolah', p.nama_sekolah, 'zona_waktu', p.zona_waktu,
       'pemeliharaan', s.pemeliharaan, 'pesan_pemeliharaan', s.pesan_pemeliharaan)
   from pengaturan p, pengaturan_sistem s where p.id = 1 and s.id = 1 $$;

-- ------------------------ FUNGSI UNTUK ADMIN -------------------------
create or replace function public.admin_simpan_pembina(
  p_id uuid, p_username text, p_password text, p_nama text, p_no_hp text, p_aktif boolean
) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid := p_id;
begin
  if not public.is_admin() then raise exception 'Hanya admin'; end if;
  if coalesce(trim(p_nama),'') = '' or length(coalesce(trim(p_username),'')) < 3 then
    raise exception 'Nama wajib diisi dan username minimal 3 karakter';
  end if;
  if coalesce(p_password,'') <> '' and length(p_password) < 8 then
    raise exception 'Password minimal 8 karakter';
  end if;
  if v_id is null then
    if coalesce(p_password,'') = '' then raise exception 'Password wajib untuk akun baru'; end if;
    insert into pembina (username, password_hash, nama, no_hp, aktif)
    values (lower(trim(p_username)), crypt(p_password, gen_salt('bf', 10)), trim(p_nama), p_no_hp, coalesce(p_aktif, true))
    returning id into v_id;
  else
    update pembina set username = lower(trim(p_username)), nama = trim(p_nama), no_hp = p_no_hp,
      aktif = coalesce(p_aktif, true),
      password_hash = case when coalesce(p_password,'') = '' then password_hash else crypt(p_password, gen_salt('bf', 10)) end,
      gagal_login = case when coalesce(p_password,'') = '' then gagal_login else 0 end,
      terkunci_sampai = case when coalesce(p_password,'') = '' then terkunci_sampai else null end
    where id = v_id;
    if coalesce(p_password,'') <> '' or p_aktif = false then
      delete from sesi_pembina where pembina_id = v_id;
    end if;
  end if;
  return v_id;
end $$;

-- ----------------------- FUNGSI UNTUK PEMBINA ------------------------
create or replace function public._sesi(p_token text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v uuid;
begin
  if (select pemeliharaan from pengaturan_sistem where id = 1) then
    raise exception '%', (select pesan_pemeliharaan from pengaturan_sistem where id = 1);
  end if;
  select s.pembina_id into v from sesi_pembina s join pembina p on p.id = s.pembina_id
  where s.token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and s.berlaku_sampai > now() and p.aktif;
  if v is null then raise exception 'SESI_BERAKHIR'; end if;
  -- dipakai log audit untuk tahu pembina mana yang mengubah data (hanya berlaku di transaksi ini)
  perform set_config('app.pembina', v::text, true);
  return v;
end $$;

-- Mengembalikan {ok:false} (bukan exception) agar hitungan gagal login tersimpan
create or replace function public.pembina_login(p_username text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u pembina%rowtype; v_token text; cfg pengaturan_sistem%rowtype; v_gagal text;
begin
  select * into cfg from pengaturan_sistem where id = 1;
  if cfg.pemeliharaan then return jsonb_build_object('ok', false, 'pesan', cfg.pesan_pemeliharaan); end if;
  v_gagal := format('Username atau password salah. Akun dikunci %s menit setelah %s kali salah.', cfg.menit_kunci, cfg.maks_gagal_login);
  select * into u from pembina where username = lower(trim(p_username)) for update;
  -- Akun tidak ada / nonaktif / terkunci: tetap hitung bcrypt dan beri pesan yang sama,
  -- supaya keberadaan username tidak bisa ditebak dari waktu respons atau isi pesan
  if length(coalesce(p_password, '')) > 200 or u.id is null or not u.aktif or u.terkunci_sampai > now() then
    perform crypt(left(coalesce(p_password, ''), 200), gen_salt('bf', 10));
    return jsonb_build_object('ok', false, 'pesan', v_gagal);
  end if;
  if u.password_hash <> crypt(p_password, u.password_hash) then
    update pembina set
      gagal_login = case when gagal_login >= cfg.maks_gagal_login - 1 then 0 else gagal_login + 1 end,
      terkunci_sampai = case when gagal_login >= cfg.maks_gagal_login - 1 then now() + make_interval(mins => cfg.menit_kunci) else null end
    where id = u.id;
    return jsonb_build_object('ok', false, 'pesan', v_gagal);
  end if;
  update pembina set gagal_login = 0, terkunci_sampai = null where id = u.id;
  delete from sesi_pembina where pembina_id = u.id and berlaku_sampai < now();
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into sesi_pembina (pembina_id, token_hash, berlaku_sampai)
  values (u.id, encode(digest(v_token, 'sha256'), 'hex'), now() + interval '7 days');
  return jsonb_build_object('ok', true, 'token', v_token, 'id', u.id, 'nama', u.nama);
end $$;

create or replace function public.pembina_logout(p_token text) returns void
language sql security definer set search_path = public, extensions as
$$ delete from sesi_pembina where token_hash = encode(digest(p_token, 'sha256'), 'hex') $$;

-- Semua data milik pembina yang login (hanya rombel sesuai jadwalnya)
create or replace function public.pembina_data(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token); v_hari_ini date; r jsonb;
begin
  select (now() at time zone zona_waktu)::date into v_hari_ini from pengaturan where id = 1;
  select jsonb_build_object(
    'profil', (select jsonb_build_object('id',id,'nama',nama,'username',username,'no_hp',no_hp) from pembina where id = v),
    'pengaturan', (select to_jsonb(g) from pengaturan g where id = 1),
    'jadwal', coalesce((select jsonb_agg(to_jsonb(j)) from jadwal j where pembina_id = v), '[]'),
    'rombel', coalesce((select jsonb_agg(to_jsonb(x)) from rombel x where
        id in (select rombel_id from jadwal where pembina_id = v)
        or id in (select rombel_id from pertemuan where pembina_id = v)), '[]'),
    -- siswa: hanya rombel dengan jadwal yang masih berlaku
    'siswa', coalesce((select jsonb_agg(to_jsonb(s) order by s.nama) from siswa s where s.rombel_id in (
        select rombel_id from jadwal where pembina_id = v and (berlaku_sampai is null or berlaku_sampai >= v_hari_ini))
        or s.id in (select a.siswa_id from absen_siswa a join pertemuan p on p.id = a.pertemuan_id where p.pembina_id = v)), '[]'),
    'libur', coalesce((select jsonb_agg(to_jsonb(l)) from libur l), '[]'),
    'absen_pembina', coalesce((select jsonb_agg(to_jsonb(a) order by a.tanggal desc) from absen_pembina a where pembina_id = v), '[]'),
    'pertemuan', coalesce((select jsonb_agg(to_jsonb(p) order by p.tanggal desc) from pertemuan p where pembina_id = v), '[]'),
    'absen_siswa', coalesce((select jsonb_agg(to_jsonb(a)) from absen_siswa a join pertemuan p on p.id = a.pertemuan_id where p.pembina_id = v), '[]'),
    'jurnal', coalesce((select jsonb_agg(to_jsonb(n)) from jurnal n join pertemuan p on p.id = n.pertemuan_id where p.pembina_id = v), '[]')
  ) into r;
  return r;
end $$;

-- Jadwal milik pembina yang berlaku pada suatu tanggal (hari libur dikecualikan)
create or replace function public._jadwal_pada(p_pembina uuid, p_tanggal date) returns setof public.jadwal
language sql stable security definer set search_path = public as $$
  select j.* from jadwal j
  where j.pembina_id = p_pembina and j.hari = extract(isodow from p_tanggal)
    and p_tanggal >= j.berlaku_mulai and (j.berlaku_sampai is null or p_tanggal <= j.berlaku_sampai)
    and not exists (select 1 from libur l where l.tanggal = p_tanggal and (l.rombel_id is null or l.rombel_id = j.rombel_id))
$$;

-- menit sejak 00:00 menjadi teks HH:MM (dibatasi dalam satu hari)
create or replace function public._jam_teks(p_menit int) returns text
language sql immutable as $$ select to_char(time '00:00' + make_interval(mins => least(greatest(p_menit, 0), 1439)), 'HH24:MI') $$;

create or replace function public.pembina_ceklok(
  p_token text, p_jenis text, p_lat double precision, p_lng double precision, p_akurasi double precision
) returns void language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token); g pengaturan%rowtype; v_tgl date; v_jarak double precision; a absen_pembina%rowtype;
  v_lokal timestamp; v_menit int; v_akhir int; v_jendela text;
begin
  select * into g from pengaturan where id = 1;
  if p_jenis is null or p_jenis not in ('datang', 'pulang') then raise exception 'Jenis ceklok tidak valid'; end if;

  -- Waktu selalu dari server, bukan dari jam HP
  v_lokal := now() at time zone g.zona_waktu;
  v_tgl := v_lokal::date;
  v_menit := extract(hour from v_lokal)::int * 60 + extract(minute from v_lokal)::int;
  if not exists (select 1 from _jadwal_pada(v, v_tgl)) then
    raise exception 'Tidak ada jadwal latihan untuk Anda hari ini';
  end if;
  if p_jenis = 'datang' then
    if not exists (select 1 from _jadwal_pada(v, v_tgl) j
        where v_menit between (extract(epoch from j.jam_mulai) / 60)::int - g.ceklok_buka_menit
                          and (extract(epoch from j.jam_selesai) / 60)::int) then
      select string_agg(_jam_teks((extract(epoch from j.jam_mulai) / 60)::int - g.ceklok_buka_menit) || '-' || to_char(j.jam_selesai, 'HH24:MI'), ', ' order by j.jam_mulai)
        into v_jendela from _jadwal_pada(v, v_tgl) j;
      raise exception 'Di luar jam ceklok datang. Hari ini dibuka pukul %', v_jendela;
    end if;
  else
    -- Satu catatan per hari: pulang mengikuti jadwal yang selesai paling akhir
    select max((extract(epoch from j.jam_selesai) / 60)::int) into v_akhir from _jadwal_pada(v, v_tgl) j;
    if v_menit < v_akhir - g.ceklok_pulang_awal_menit then
      raise exception 'Ceklok pulang baru dibuka pukul %', _jam_teks(v_akhir - g.ceklok_pulang_awal_menit);
    end if;
    if v_menit > v_akhir + g.ceklok_batas_pulang_menit then
      raise exception 'Ceklok pulang sudah ditutup pukul %', _jam_teks(v_akhir + g.ceklok_batas_pulang_menit);
    end if;
  end if;

  if g.latitude is null or g.longitude is null then raise exception 'Admin belum mengatur titik lokasi'; end if;
  if p_lat is null or p_lng is null or p_akurasi is null then raise exception 'Lokasi GPS tidak tersedia'; end if;
  if not (p_akurasi >= 0 and p_akurasi <= greatest(g.radius_meter, 100)) then
    raise exception 'Akurasi GPS kurang baik (± % m). Pindah ke area terbuka lalu coba lagi.', round(p_akurasi::numeric);
  end if;
  v_jarak := 2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(p_lat - g.latitude) / 2), 2) +
    cos(radians(g.latitude)) * cos(radians(p_lat)) * power(sin(radians(p_lng - g.longitude) / 2), 2))));
  if not (v_jarak <= g.radius_meter) then
    raise exception 'Di luar radius: jarak Anda % m, batas % m', round(v_jarak::numeric), g.radius_meter;
  end if;
  select * into a from absen_pembina where pembina_id = v and tanggal = v_tgl for update;
  if p_jenis = 'datang' then
    if a.id is not null then raise exception 'Kehadiran hari ini sudah tercatat'; end if;
    insert into absen_pembina (pembina_id, tanggal, jam_datang, status, lat_datang, lng_datang, jarak_meter)
    values (v, v_tgl, now(), 'hadir', p_lat, p_lng, round(v_jarak));
  else
    if a.id is null or a.jam_datang is null then raise exception 'Belum ceklok datang'; end if;
    if a.jam_pulang is not null then raise exception 'Sudah ceklok pulang'; end if;
    update absen_pembina set jam_pulang = now(), lat_pulang = p_lat, lng_pulang = p_lng where id = a.id;
  end if;
end $$;

create or replace function public.pembina_izin(p_token text, p_tanggal date, p_status text, p_keterangan text)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token); v_hari_ini date;
begin
  select (now() at time zone zona_waktu)::date into v_hari_ini from pengaturan where id = 1;
  if p_status is null or p_status not in ('izin','sakit') then raise exception 'Status tidak valid'; end if;
  if p_tanggal is null or p_tanggal < v_hari_ini then raise exception 'Tanggal tidak boleh sebelum hari ini'; end if;
  if coalesce(trim(p_keterangan),'') = '' then raise exception 'Keterangan wajib diisi'; end if;
  if length(p_keterangan) > 500 then raise exception 'Keterangan maksimal 500 karakter'; end if;
  if not exists (select 1 from _jadwal_pada(v, p_tanggal)) then
    raise exception 'Tidak ada jadwal latihan untuk Anda pada tanggal itu';
  end if;
  if exists (select 1 from absen_pembina where pembina_id = v and tanggal = p_tanggal) then
    raise exception 'Sudah ada catatan kehadiran pada tanggal itu';
  end if;
  insert into absen_pembina (pembina_id, tanggal, status, keterangan) values (v, p_tanggal, p_status, trim(p_keterangan));
end $$;

-- Pastikan jadwal milik pembina dan tanggalnya sah, lalu ambil/buat pertemuan
create or replace function public._pertemuan(p_pembina uuid, p_jadwal uuid, p_tanggal date) returns uuid
language plpgsql security definer set search_path = public as $$
declare j jadwal%rowtype; v uuid; v_hari_ini date;
begin
  select (now() at time zone zona_waktu)::date into v_hari_ini from pengaturan where id = 1;
  select * into j from jadwal where id = p_jadwal and pembina_id = p_pembina;
  if j.id is null then raise exception 'Jadwal tidak ditemukan untuk akun ini'; end if;
  if p_tanggal is null or p_tanggal > v_hari_ini then raise exception 'Tanggal belum tiba'; end if;
  if extract(isodow from p_tanggal) <> j.hari or p_tanggal < j.berlaku_mulai
     or (j.berlaku_sampai is not null and p_tanggal > j.berlaku_sampai) then
    raise exception 'Tanggal tidak sesuai jadwal';
  end if;
  if exists (select 1 from libur where tanggal = p_tanggal and (rombel_id is null or rombel_id = j.rombel_id)) then
    raise exception 'Tanggal ini ditandai libur';
  end if;
  insert into pertemuan (jadwal_id, rombel_id, pembina_id, tanggal)
  values (j.id, j.rombel_id, p_pembina, p_tanggal)
  on conflict (jadwal_id, tanggal) do nothing;
  select id into v from pertemuan where jadwal_id = j.id and tanggal = p_tanggal and pembina_id = p_pembina;
  if v is null then raise exception 'Pertemuan ini tercatat atas pembina lain'; end if;
  return v;
end $$;

-- p_data: [{"siswa_id": "...", "status": "hadir", "keterangan": ""}]
create or replace function public.pembina_simpan_absen(p_token text, p_jadwal uuid, p_tanggal date, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token); v_p uuid; v_rombel uuid; x record;
begin
  if jsonb_typeof(p_data) <> 'array' or jsonb_array_length(p_data) > 500 then
    raise exception 'Data absen tidak valid (maksimal 500 siswa)';
  end if;
  v_p := public._pertemuan(v, p_jadwal, p_tanggal);
  select rombel_id into v_rombel from pertemuan where id = v_p;
  for x in select * from jsonb_to_recordset(p_data) as t(siswa_id uuid, status text, keterangan text) loop
    if not exists (select 1 from siswa where id = x.siswa_id and rombel_id = v_rombel and aktif)
       and not exists (select 1 from absen_siswa where pertemuan_id = v_p and siswa_id = x.siswa_id) then
      raise exception 'Siswa bukan anggota rombel ini';
    end if;
    if length(coalesce(x.keterangan, '')) > 500 then raise exception 'Keterangan maksimal 500 karakter'; end if;
    insert into absen_siswa (pertemuan_id, siswa_id, status, keterangan)
    values (v_p, x.siswa_id, x.status, nullif(trim(x.keterangan), ''))
    on conflict (pertemuan_id, siswa_id) do update set status = excluded.status, keterangan = excluded.keterangan;
  end loop;
end $$;

create or replace function public.pembina_simpan_jurnal(
  p_token text, p_jadwal uuid, p_tanggal date, p_materi text, p_kegiatan text, p_kendala text, p_tindak text
) returns void language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token); v_p uuid;
begin
  if coalesce(trim(p_materi),'') = '' or coalesce(trim(p_kegiatan),'') = '' then
    raise exception 'Materi latihan dan kegiatan wajib diisi';
  end if;
  if length(trim(p_materi)) > 500 or length(trim(p_kegiatan)) > 5000
     or length(coalesce(p_kendala, '')) > 2000 or length(coalesce(p_tindak, '')) > 2000 then
    raise exception 'Teks terlalu panjang (materi 500, kegiatan 5000, kendala dan tindak lanjut 2000 karakter)';
  end if;
  v_p := public._pertemuan(v, p_jadwal, p_tanggal);
  insert into jurnal (pertemuan_id, materi_latihan, kegiatan, kendala, tindak_lanjut)
  values (v_p, trim(p_materi), trim(p_kegiatan), p_kendala, p_tindak)
  on conflict (pertemuan_id) do update set materi_latihan = excluded.materi_latihan,
    kegiatan = excluded.kegiatan, kendala = excluded.kendala, tindak_lanjut = excluded.tindak_lanjut,
    diperbarui_pada = now();
end $$;

create or replace function public.pembina_materi(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token);
begin
  return jsonb_build_object(
    'materi', coalesce((select jsonb_agg(to_jsonb(m) - 'admin_id' order by m.dibuat_pada desc) from materi m), '[]'),
    'komentar', coalesce((select jsonb_agg(jsonb_build_object(
        'id', k.id, 'materi_id', k.materi_id, 'parent_id', k.parent_id, 'isi', k.isi, 'dibuat_pada', k.dibuat_pada,
        'penulis', coalesce(p.nama, a.nama), 'dari_admin', k.admin_id is not null,
        'milik_saya', coalesce(k.pembina_id = v, false)) order by k.dibuat_pada)
      from komentar_materi k left join pembina p on p.id = k.pembina_id left join admin a on a.id = k.admin_id), '[]'));
end $$;

create or replace function public.pembina_komentar(p_token text, p_materi uuid, p_parent uuid, p_isi text)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token);
begin
  insert into komentar_materi (materi_id, pembina_id, parent_id, isi) values (p_materi, v, p_parent, trim(p_isi));
end $$;

create or replace function public.pembina_hapus_komentar(p_token text, p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := public._sesi(p_token);
begin
  delete from komentar_materi where id = p_id and pembina_id = v;
end $$;

create or replace function public.pembina_ganti_password(p_token text, p_lama text, p_baru text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare v uuid := public._sesi(p_token);
begin
  if length(coalesce(p_baru,'')) < 8 then raise exception 'Password baru minimal 8 karakter'; end if;
  if not exists (select 1 from pembina where id = v and password_hash = crypt(p_lama, password_hash)) then
    raise exception 'Password lama salah';
  end if;
  update pembina set password_hash = crypt(p_baru, gen_salt('bf', 10)) where id = v;
  delete from sesi_pembina where pembina_id = v and token_hash <> encode(digest(p_token, 'sha256'), 'hex');
end $$;

-- ----------------------- BATAS PANJANG TEKS ---------------------------
-- NOT VALID: berlaku untuk data baru/diubah, data lama tidak diperiksa ulang
do $$
declare c record;
begin
  for c in select * from (values
    ('jurnal','ck_jurnal_panjang',$e$length(materi_latihan) <= 500 and length(kegiatan) <= 5000 and length(coalesce(kendala,'')) <= 2000 and length(coalesce(tindak_lanjut,'')) <= 2000$e$),
    ('absen_siswa','ck_absen_siswa_ket',$e$length(coalesce(keterangan,'')) <= 500$e$),
    ('absen_pembina','ck_absen_pembina_ket',$e$length(coalesce(keterangan,'')) <= 500$e$),
    ('pembina','ck_pembina_panjang',$e$length(nama) <= 100 and length(username) <= 50 and length(coalesce(no_hp,'')) <= 30$e$),
    ('siswa','ck_siswa_panjang',$e$length(nama) <= 150 and length(nis) <= 30$e$),
    ('rombel','ck_rombel_panjang',$e$length(nama) <= 50 and length(coalesce(tingkat,'')) <= 20$e$),
    ('materi','ck_materi_panjang',$e$length(judul) <= 200 and length(coalesce(deskripsi,'')) <= 5000 and length(coalesce(tautan,'')) <= 1000 and length(coalesce(file_nama,'')) <= 255$e$),
    ('libur','ck_libur_panjang',$e$length(keterangan) <= 200$e$),
    ('pengaturan','ck_pengaturan_panjang',$e$length(nama_sekolah) <= 150$e$)
  ) as t(tabel, nama, ekspr)
  loop
    if not exists (select 1 from pg_constraint where conname = c.nama and conrelid = format('public.%I', c.tabel)::regclass) then
      execute format('alter table public.%I add constraint %I check (%s) not valid', c.tabel, c.nama, c.ekspr);
    end if;
  end loop;
end $$;

-- --------------------------- LOG AUDIT --------------------------------
-- Mencatat siapa, kapan, dan apa yang berubah pada data penting. Hanya bisa ditambah:
-- tidak ada yang bisa mengubah atau menghapus log lewat API, termasuk admin.
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  aktor_tipe text not null,
  aktor_id uuid,
  aktor_nama text,
  tabel text not null,
  aksi text not null check (aksi in ('INSERT','UPDATE','DELETE')),
  baris_id text,
  konteks text,
  lama jsonb,
  baru jsonb
);
-- Database lama: perluas daftar jenis pelaku agar mencakup 'superadmin'
alter table public.audit_log drop constraint if exists audit_log_aktor_tipe_check;
alter table public.audit_log add constraint audit_log_aktor_tipe_check
  check (aktor_tipe in ('admin','superadmin','pembina','sistem'));
create index if not exists idx_audit_waktu on public.audit_log(waktu desc);
create index if not exists idx_audit_tabel on public.audit_log(tabel, waktu desc);

create or replace function public.audit_tolak_ubah() returns trigger
language plpgsql set search_path = public as $$
begin raise exception 'Log audit tidak dapat diubah atau dihapus'; end $$;
drop trigger if exists trg_audit_kunci on public.audit_log;
create trigger trg_audit_kunci before update or delete on public.audit_log
for each row execute function public.audit_tolak_ubah();
drop trigger if exists trg_audit_kunci_hapus_semua on public.audit_log;
create trigger trg_audit_kunci_hapus_semua before truncate on public.audit_log
for each statement execute function public.audit_tolak_ubah();

create or replace function public.audit_catat() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o jsonb; n jsonb; v_tipe text := 'sistem'; v_id uuid; v_nama text; v_ctx text;
  v_pb text := nullif(current_setting('app.pembina', true), '');
begin
  o := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  if tg_table_name = 'pembina' then
    -- hash password dan hitungan gagal login tidak masuk log
    o := o - 'password_hash' - 'gagal_login' - 'terkunci_sampai';
    n := n - 'password_hash' - 'gagal_login' - 'terkunci_sampai';
    if tg_op = 'UPDATE' and old.password_hash is distinct from new.password_hash then
      n := n || '{"password_diubah": true}'::jsonb;
    end if;
  end if;
  if tg_op = 'UPDATE' and o = n then return null; end if;

  if v_pb is not null then
    v_tipe := 'pembina'; v_id := v_pb::uuid;
    select nama into v_nama from pembina where id = v_id;
  elsif auth.uid() is not null and exists (select 1 from admin where id = auth.uid()) then
    v_id := auth.uid();
    select nama, peran into v_nama, v_tipe from admin where id = v_id;
  end if;

  v_ctx := case tg_table_name
    when 'pembina' then coalesce(n, o) ->> 'nama'
    when 'rombel' then coalesce(n, o) ->> 'nama'
    when 'siswa' then coalesce(n, o) ->> 'nama'
    when 'materi' then coalesce(n, o) ->> 'judul'
    when 'libur' then (coalesce(n, o) ->> 'tanggal') || ' ' || (coalesce(n, o) ->> 'keterangan')
    when 'pengaturan' then 'Pengaturan'
    when 'pengaturan_sistem' then 'Pengaturan sistem'
    when 'admin' then coalesce(n, o) ->> 'nama'
    when 'komentar_materi' then left(coalesce(n, o) ->> 'isi', 60)
    when 'absen_pembina' then (select nama from pembina where id = (coalesce(n, o) ->> 'pembina_id')::uuid) || ' • ' || (coalesce(n, o) ->> 'tanggal')
    when 'jadwal' then (select nama from pembina where id = (coalesce(n, o) ->> 'pembina_id')::uuid) || ' • ' || (select nama from rombel where id = (coalesce(n, o) ->> 'rombel_id')::uuid)
    when 'pertemuan' then (select nama from rombel where id = (coalesce(n, o) ->> 'rombel_id')::uuid) || ' • ' || (coalesce(n, o) ->> 'tanggal')
    when 'absen_siswa' then (select nama from siswa where id = (coalesce(n, o) ->> 'siswa_id')::uuid) || ' • ' || (select tanggal::text from pertemuan where id = (coalesce(n, o) ->> 'pertemuan_id')::uuid)
    when 'jurnal' then (select r.nama || ' • ' || p.tanggal from pertemuan p join rombel r on r.id = p.rombel_id where p.id = (coalesce(n, o) ->> 'pertemuan_id')::uuid)
  end;

  insert into audit_log (aktor_tipe, aktor_id, aktor_nama, tabel, aksi, baris_id, konteks, lama, baru)
  values (v_tipe, v_id, v_nama, tg_table_name, tg_op, coalesce(n, o) ->> 'id', v_ctx, o, n);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['pembina','rombel','siswa','jadwal','libur','absen_pembina','pertemuan',
    'absen_siswa','jurnal','materi','komentar_materi','pengaturan','admin','pengaturan_sistem']
  loop
    execute format('drop trigger if exists trg_audit on public.%I', t);
    execute format('create trigger trg_audit after insert or update or delete on public.%I
      for each row execute function public.audit_catat()', t);
  end loop;
end $$;

alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
drop policy if exists admin_baca on public.audit_log;
create policy admin_baca on public.audit_log for select to authenticated using (public.is_admin());

-- ------------------------- IZIN EKSEKUSI -----------------------------
revoke execute on function public._sesi(text) from public, anon, authenticated;
revoke execute on function public._jadwal_pada(uuid, date) from public, anon, authenticated;
revoke execute on function public._jam_teks(int) from public, anon, authenticated;
revoke execute on function public._pertemuan(uuid, uuid, date) from public, anon, authenticated;
revoke execute on function public.cek_komentar() from public, anon, authenticated;
revoke execute on function public.audit_catat() from public, anon, authenticated;
revoke execute on function public.audit_tolak_ubah() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.admin_simpan_pembina(uuid,text,text,text,text,boolean) from public, anon;
grant execute on function public.admin_simpan_pembina(uuid,text,text,text,text,boolean) to authenticated;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.is_superadmin() from public, anon;
grant execute on function public.is_superadmin() to authenticated;
grant execute on function
  public.info_publik(), public.pembina_login(text,text), public.pembina_logout(text), public.pembina_data(text),
  public.pembina_ceklok(text,text,double precision,double precision,double precision),
  public.pembina_izin(text,date,text,text), public.pembina_simpan_absen(text,uuid,date,jsonb),
  public.pembina_simpan_jurnal(text,uuid,date,text,text,text,text), public.pembina_materi(text),
  public.pembina_komentar(text,uuid,uuid,text), public.pembina_hapus_komentar(text,uuid),
  public.pembina_ganti_password(text,text,text)
to anon, authenticated;

-- ---------------------------- STORAGE --------------------------------
-- Bucket publik: file hanya bisa dibuka bila tahu tautannya (nama acak).
-- Unggah, daftar, dan hapus hanya untuk admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materi', 'materi', true, 10485760, array[
  'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists materi_admin on storage.objects;
create policy materi_admin on storage.objects for all to authenticated
  using (bucket_id = 'materi' and public.is_admin())
  with check (bucket_id = 'materi' and public.is_admin());

notify pgrst, 'reload schema';
