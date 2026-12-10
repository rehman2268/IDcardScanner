'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { getMe, logout } from '@/lib/api';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    getMe().catch(() => router.replace('/login'));
  }, [router]);

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <header className="topbar">
      <Link className="brand" href="/">CardScan</Link>
      <nav aria-label="Main navigation">
        <Link className={pathname === '/' ? 'nav-link active' : 'nav-link'} href="/">Scan</Link>
        <Link className={pathname.startsWith('/cards') ? 'nav-link active' : 'nav-link'} href="/cards">Saved cards</Link>
      </nav>
      <button className="icon-button" type="button" onClick={handleLogout} aria-label="Logout" title="Logout">
        <LogOut size={18} />
      </button>
    </header>
  );
}
