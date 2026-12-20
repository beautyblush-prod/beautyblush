'use client';

import { useCart } from '@/lib/cart-context';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import Drawer, { type NavCategory } from './Drawer';

export default function Navbar({ categories }: { categories: NavCategory[] }) {
  const [open, setOpen] = useState(false);
  const { itemCount } = useCart();
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ivory">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
          <div className="flex justify-start">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="-ml-2 p-2 text-plum transition-colors hover:text-plum-hover"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </svg>
            </button>
          </div>

          {/* Logo: replace /public/logo.png when the client provides it */}
          <Link href="/" className="flex justify-center">
            <Image
              src="/logo.png"
              alt="Beauty Blush"
              width={160}
              height={48}
              preload
              className="h-8 w-auto max-w-full object-contain sm:h-10"
            />
          </Link>

          <div className="flex items-center justify-end gap-3">
            <Link href="/products" aria-label="Search" className="p-2 text-plum transition-colors hover:text-plum-hover">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </Link>
            <Link
              href="/cart"
              aria-label="Cart"
              className="relative -mr-2 p-2 text-plum transition-colors hover:text-plum-hover"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M5 8h14l-1 12H6L5 8z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              {itemCount > 0 && (
                <span className="absolute right-0 top-0 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-plum px-1 text-[10px] font-medium text-ivory">
                  {itemCount > 9 ? '9+' : itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <Drawer open={open} onClose={close} categories={categories} />
    </>
  );
}
