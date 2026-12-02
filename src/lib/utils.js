export const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
export const STATUS = ['hadir', 'izin', 'sakit', 'alpa'];
export const LABEL = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa' };
export const ZONA = [
  { value: 'Asia/Jakarta', label: 'WIB' },
  { value: 'Asia/Makassar', label: 'WITA' },
  { value: 'Asia/Jayapura', label: 'WIT' },
];

export function hariIni(zona = 'Asia/Jakarta') {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function jamSekarang(zona = 'Asia/Jakarta') {
  return new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}
export function sapaan(zona) {
  const jam = Number(jamSekarang(zona).slice(0, 2));
  if (jam >= 4 && jam < 11) return 'Selamat pagi';
  if (jam >= 11 && jam < 15) return 'Selamat siang';
  if (jam >= 15 && jam < 18) return 'Selamat sore';
  return 'Selamat malam';
}
export function awalBulan(tgl) { return `${tgl.slice(0, 7)}-01`; }
export function hariKe(tgl) { return new Date(`${tgl}T00:00:00Z`).getUTCDay() || 7; }
export function tambahHari(tgl, n) {
  const d = new Date(`${tgl}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function fmtTanggal(tgl) {
  if (!tgl) return '-';
  return new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${tgl}T00:00:00Z`));
}
export function fmtJam(iso, zona = 'Asia/Jakarta') {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', { timeZone: zona, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
export function fmtWaktu(iso, zona = 'Asia/Jakarta') {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', { timeZone: zona, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}
export function fmtTgl(iso, zona = 'Asia/Jakarta') {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', { timeZone: zona, dateStyle: 'medium' }).format(new Date(iso));
}
export function jarakMeter(lat1, lng1, lat2, lng2) {
  const r = (d) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export const petakan = (rows, key = 'id') => new Map((rows || []).map((r) => [r[key], r]));
export const urutNama = (rows) => [...(rows || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true }));
export const urlAman = (u) => (/^https?:\/\//i.test(u || '') ? u : null);
