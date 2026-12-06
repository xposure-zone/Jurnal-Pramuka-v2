'use client';
import { LayoutDashboard, UserCog, School, Users, CalendarDays, BookOpen, ClipboardCheck, ClipboardList, NotebookText, Settings, History } from 'lucide-react';
import AppShell from '@/components/AppShell';

const menu = [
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

export default function Layout({ children }) {
  return <AppShell role="admin" menu={menu}>{children}</AppShell>;
}
