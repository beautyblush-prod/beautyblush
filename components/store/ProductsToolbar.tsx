'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export interface FilterCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
}

export interface FilterBrand {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  categories: FilterCategory[];
  brands: FilterBrand[];
  total: number;
}

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

const label = 'text-[11px] font-medium uppercase tracking-[0.25em] text-gold';
const input =
  'w-full border border-line bg-white/60 px-3 py-2.5 text-sm text-plum outline-none placeholder:text-muted focus:border-plum';

export default function ProductsToolbar({ categories, brands, total }: Props) {
  const router = useRouter();
  const sp = useSearchParams();

  const q = sp.get('q') ?? '';
  const category = sp.get('category') ?? '';
  const brand = sp.get('brand') ?? '';
  const min = sp.get('min') ?? '';
  const max = sp.get('max') ?? '';
  const sort = sp.get('sort') ?? 'newest';

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ category, brand, min, max });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const go = (updates: Record<string, string>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(updates).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    p.delete('page');
    const s = p.toString();
    router.push(s ? `/products?${s}` : '/products');
  };

  const openPanel = () => {
    setDraft({ category, brand, min, max });
    setOpen(true);
  };

  const apply = () => {
    let { min: lo, max: hi } = draft;
    if (lo && hi && Number(lo) > Number(hi)) [lo, hi] = [hi, lo];
    go({ category: draft.category, brand: draft.brand, min: lo, max: hi });
    setOpen(false);
  };

  const clearAll = () => {
    go({ category: '', brand: '', min: '', max: '' });
    setOpen(false);
  };

  const parents = categories.filter(c => !c.parent_id);
  const childrenOf = (id: string) => categories.filter(c => c.parent_id === id);

  const chips: { text: string; clear: Record<string, string> }[] = [];
  if (q) chips.push({ text: `“${q}”`, clear: { q: '' } });
  if (category) chips.push({ text: categories.find(c => c.slug === category)?.name ?? category, clear: { category: '' } });
  if (brand) chips.push({ text: brands.find(b => b.slug === brand)?.name ?? brand, clear: { brand: '' } });
  if (min || max) {
    chips.push({
      text: min && max ? `Rs ${min} – ${max}` : min ? `From Rs ${min}` : `Up to Rs ${max}`,
      clear: { min: '', max: '' },
    });
  }

  const activeCount = [category, brand, min || max].filter(Boolean).length;

  const option = (active: boolean) =>
    `-mx-2 block w-full rounded px-2 py-1.5 text-left text-sm transition-colors ${
      active ? 'bg-blush-pale font-medium text-plum' : 'text-muted hover:text-plum'
    }`;

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          className="relative flex-1"
          onSubmit={e => {
            e.preventDefault();
            const v = new FormData(e.currentTarget).get('q');
            go({ q: String(v ?? '').trim() });
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input key={q} name="q" defaultValue={q} placeholder="Search products" className={`${input} pl-10`} />
        </form>

        <div className="flex items-center gap-3">
          <button
            onClick={openPanel}
            className="flex flex-1 items-center justify-center gap-2 border border-plum px-5 py-2.5 text-xs font-medium uppercase tracking-[0.15em] text-plum transition-colors hover:bg-plum hover:text-ivory sm:flex-none"
          >
            Filters{activeCount > 0 && ` (${activeCount})`}
          </button>
          <select
            value={sort}
            onChange={e => go({ sort: e.target.value === 'newest' ? '' : e.target.value })}
            aria-label="Sort by"
            className="flex-1 border border-line bg-transparent px-3 py-2.5 text-sm text-plum outline-none focus:border-plum sm:flex-none"
          >
            {SORTS.map(s => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap items-center gap-2">
        <p className="mr-2 text-sm text-muted">
          {total} product{total !== 1 ? 's' : ''}
        </p>
        {chips.map(chip => (
          <button
            key={chip.text}
            onClick={() => go(chip.clear)}
            className="flex items-center gap-1.5 rounded-full border border-line bg-blush-pale px-3 py-1 text-xs text-plum transition-colors hover:border-plum"
          >
            {chip.text}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        ))}
      </div>

      {/* Filter panel */}
      <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} inert={!open}>
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-plum/30 backdrop-blur-sm transition-opacity duration-300 ${
            open ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          className={`absolute inset-y-0 right-0 flex w-[90%] max-w-100 flex-col bg-ivory transition-transform duration-300 ease-out ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
            <span className="font-display text-2xl text-plum">Filters</span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close filters"
              className="-mr-2 p-2 text-plum hover:text-plum-hover"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6">
            <section>
              <p className={label}>Category</p>
              <div className="mt-3">
                <button onClick={() => setDraft(d => ({ ...d, category: '' }))} className={option(!draft.category)}>
                  All categories
                </button>
                {parents.map(cat => (
                  <div key={cat.id}>
                    <button
                      onClick={() => setDraft(d => ({ ...d, category: cat.slug }))}
                      className={option(draft.category === cat.slug)}
                    >
                      {cat.name}
                    </button>
                    {childrenOf(cat.id).map(sub => (
                      <button
                        key={sub.id}
                        onClick={() => setDraft(d => ({ ...d, category: sub.slug }))}
                        className={`${option(draft.category === sub.slug)} pl-6`}
                      >
                        {sub.name}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            {brands.length > 0 && (
              <section>
                <p className={label}>Brand</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {brands.map(b => {
                    const active = draft.brand === b.slug;
                    return (
                      <button
                        key={b.id}
                        onClick={() => setDraft(d => ({ ...d, brand: active ? '' : b.slug }))}
                        className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                          active ? 'border-plum bg-plum text-ivory' : 'border-line text-plum hover:border-plum'
                        }`}
                      >
                        {b.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section>
              <p className={label}>Price (Rs)</p>
              <div className="mt-3 flex items-center gap-3">
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Min"
                  value={draft.min}
                  onChange={e => setDraft(d => ({ ...d, min: e.target.value }))}
                  className={input}
                />
                <span className="text-muted">–</span>
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Max"
                  value={draft.max}
                  onChange={e => setDraft(d => ({ ...d, max: e.target.value }))}
                  className={input}
                />
              </div>
            </section>
          </div>

          <div className="flex shrink-0 gap-3 border-t border-line px-5 py-4">
            <button
              onClick={clearAll}
              className="flex-1 border border-line py-3 text-xs font-medium uppercase tracking-[0.15em] text-plum transition-colors hover:border-plum"
            >
              Clear all
            </button>
            <button
              onClick={apply}
              className="flex-1 border border-plum bg-plum py-3 text-xs font-medium uppercase tracking-[0.15em] text-ivory transition-colors hover:bg-plum-hover"
            >
              Apply
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
