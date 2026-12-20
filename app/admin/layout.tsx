'use client';

import { createSupabaseBrowserClient } from '@/lib/supabase-browser';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Orders', href: '/admin/orders' },
  { label: 'Products', href: '/admin/products' },
  { label: 'Categories', href: '/admin/categories' },
  { label: 'Brands', href: '/admin/brands' },
  { label: 'Banners', href: '/admin/banners' },
  { label: 'Promo Banners', href: '/admin/promo-banners' },
  { label: 'Settings', href: '/admin/settings' },
];

function isActive(pathname: string, href: string) {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [checking, setChecking] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace('/admin/login');
      } else {
        setEmail(user.email ?? '');
        setChecking(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) router.replace('/admin/login');
    });

    return () => subscription.unsubscribe();
  }, [router]);

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace('/admin/login');
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100">
        <p className="text-sm text-neutral-500">Loading...</p>
      </div>
    );
  }

  const title = NAV_ITEMS.find(i => isActive(pathname, i.href))?.label ?? 'Admin';

  return (
    <div className="min-h-screen bg-neutral-100">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-neutral-900 transition-transform md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-white/10 p-6">
          <p className="text-lg font-semibold text-white">Beauty Blush</p>
          <p className="mt-1 text-xs text-neutral-400">Admin Panel</p>
        </div>

        <nav className="flex-1 py-4">
          {NAV_ITEMS.map(item => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block border-l-4 px-6 py-3 text-sm ${
                  active
                    ? 'border-white bg-white/10 font-medium text-white'
                    : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="mb-3 truncate text-xs text-neutral-400">{email}</p>
          <button
            onClick={handleLogout}
            className="w-full rounded border border-white/20 py-2 text-xs font-medium uppercase tracking-wider text-neutral-300 hover:bg-white/10 hover:text-white"
          >
            Sign Out
          </button>
          <Link href="/" target="_blank" className="mt-3 block text-center text-xs text-neutral-400 hover:text-white">
            View Store ↗
          </Link>
        </div>
      </aside>

      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/50 md:hidden" />}

      <div className="flex min-h-screen flex-col md:ml-60">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-neutral-200 bg-white px-4">
          <button onClick={() => setOpen(p => !p)} className="p-1 text-neutral-600 md:hidden" aria-label="Toggle menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <h1 className="text-base font-semibold">{title}</h1>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/admin/login') return <>{children}</>;
  return <AdminShell>{children}</AdminShell>;
}
