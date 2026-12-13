'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export interface NavCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  image_url: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  categories: NavCategory[];
}

const mainLink = 'block border-b border-line py-3 font-display text-xl text-plum transition-colors hover:text-plum-hover';

export default function Drawer({ open, onClose, categories }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const parents = categories.filter(c => !c.parent_id);
  const childrenOf = (id: string) => categories.filter(c => c.parent_id === id);

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} inert={!open}>
      {/* Blurred backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-plum/30 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 left-0 flex w-[85%] max-w-[380px] flex-col bg-ivory transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <span className="font-display text-2xl text-plum">Menu</span>
          <button onClick={onClose} aria-label="Close menu" className="-mr-2 p-2 text-plum hover:text-plum-hover">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-5 py-2">
          <Link href="/" onClick={onClose} className={mainLink}>
            Home
          </Link>
          <Link href="/products" onClick={onClose} className={mainLink}>
            All Products
          </Link>

          {parents.length > 0 && (
            <p className="pb-1 pt-6 text-[11px] font-medium uppercase tracking-[0.2em] text-gold">Categories</p>
          )}

          {parents.map(cat => {
            const subs = childrenOf(cat.id);

            if (subs.length === 0) {
              return (
                <Link key={cat.id} href={`/category/${cat.slug}`} onClick={onClose} className={mainLink}>
                  {cat.name}
                </Link>
              );
            }

            const isOpen = expanded === cat.id;
            return (
              <div key={cat.id} className="border-b border-line">
                <button
                  onClick={() => setExpanded(isOpen ? null : cat.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between py-3 text-left font-display text-xl text-plum transition-colors hover:text-plum-hover"
                >
                  {cat.name}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className={`text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                {isOpen && (
                  <ul className="mb-3 ml-1 space-y-1 border-l border-line pl-4">
                    <li>
                      <Link
                        href={`/category/${cat.slug}`}
                        onClick={onClose}
                        className="block py-1.5 text-sm font-medium text-plum hover:text-plum-hover"
                      >
                        View all
                      </Link>
                    </li>
                    {subs.map(sub => (
                      <li key={sub.id}>
                        <Link
                          href={`/category/${sub.slug}`}
                          onClick={onClose}
                          className="block py-1.5 text-sm text-muted hover:text-plum"
                        >
                          {sub.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-line px-5 py-4">
          <Link href="/track-order" onClick={onClose} className="text-sm text-muted hover:text-plum">
            Track Order
          </Link>
        </div>
      </aside>
    </div>
  );
}
