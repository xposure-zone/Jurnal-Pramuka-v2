import { LayoutDashboard, UserCog, School, Users, CalendarDays, BookOpen, ClipboardCheck, ClipboardList, NotebookText, Settings, History, ShieldCheck, SlidersHorizontal, DatabaseBackup, ScrollText } from 'lucide-react';

export const menuAdmin = [
  { href: '/admin', label: 'Dashboard', short: 'Beranda', icon: LayoutDashboard },
  { href: '/admin/rekap-pembina', label: 'Rekap Pembina', short: 'Pembina', icon: ClipboardCheck },
  { href: '/admin/rekap-siswa', label: 'Rekap Siswa', short: 'Siswa', icon: ClipboardList },
  { href: '/admin/rekap-jurnal', label: 'Rekap Jurnal', short: 'Jurnal', icon: NotebookText },
  { href: '/admin/materi', label: 'Materi', icon: BookOpen },
  { href: '/admin/pembina', label: 'Data Pembina', icon: UserCog },
  { href: '/admin/rombel', label: 'Data Rombel', icon: School },
  { href: '/admin/siswa', label: 'Data Siswa', icon: Users },
  { href: '/admin/jadwal', label: 'Jadwal & Libur', icon: CalendarDays },
  { href: '/admin/pengaturan', label: 'Pengaturan', icon: Settings },
  { href: '/admin/log', label: 'Log Aktivitas', icon: History },
];

// Hanya tampil bila yang masuk adalah SuperAdmin (di depan menu admin)
export const menuSuper = [
  { href: '/superadmin', label: 'Akun Admin', short: 'Akun', icon: ShieldCheck },
  { href: '/superadmin/sistem', label: 'Pengaturan Sistem', short: 'Sistem', icon: SlidersHorizontal },
  { href: '/superadmin/backup', label: 'Backup & Ekspor', short: 'Backup', icon: DatabaseBackup },
  { href: '/superadmin/log', label: 'Log Audit', short: 'Log', icon: ScrollText },
];
