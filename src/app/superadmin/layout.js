'use client';
import AppShell from '@/components/AppShell';
import { menuAdmin } from '@/components/menus';

export default function Layout({ children }) {
  return <AppShell role="superadmin" menu={menuAdmin}>{children}</AppShell>;
}
