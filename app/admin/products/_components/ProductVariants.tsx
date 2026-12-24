'use client';

import type { ProductOption, ProductVariant } from '@/lib/types';
import type { Dispatch, SetStateAction } from 'react';
import { useState } from 'react';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const inputClass = 'rounded border border-neutral-300 px-2 py-1.5 text-sm outline-none focus:border-neutral-900';
const MAX_TYPES = 3;

interface Props {
  productId: string;
  options: ProductOption[];
  setOptions: Dispatch<SetStateAction<ProductOption[]>>;
  variants: ProductVariant[];
  setVariants: Dispatch<SetStateAction<ProductVariant[]>>;
  onChanged: () => void; // refresh the products list
}

export default function ProductVariants({ productId, options, setOptions, variants, setVariants, onChanged }: Props) {
  const [draft, setDraft] = useState<ProductOption[]>(options);
  const [pending, setPending] = useState<Record<number, { value: string; color: string }>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const dirty = JSON.stringify(draft) !== JSON.stringify(options);
  const total = variants.reduce((sum, v) => sum + v.stock_quantity, 0);

  function setPendingField(i: number, patch: Partial<{ value: string; color: string }>) {
    setPending(prev => {
      const current = prev[i] ?? { value: '', color: '' };
      return { ...prev, [i]: { ...current, ...patch } };
    });
  }

  function addType() {
    if (draft.length >= MAX_TYPES) return;
    setDraft(prev => [...prev, { name: '', values: [] }]);
  }

  function removeType(i: number) {
    setDraft(prev => prev.filter((_, idx) => idx !== i));
    setPending({});
  }

  function renameType(i: number, name: string) {
    setDraft(prev => prev.map((o, idx) => (idx === i ? { ...o, name } : o)));
  }

  function addValue(i: number) {
    const value = (pending[i]?.value ?? '').trim();
    const color = pending[i]?.color || null;
    if (!value) return;
    if (draft[i].values.some(v => v.value.toLowerCase() === value.toLowerCase())) {
      setError(`"${value}" is already added`);
      return;
    }
    setError('');
    setDraft(prev => prev.map((o, idx) => (idx === i ? { ...o, values: [...o.values, { value, color_hex: color }] } : o)));
    setPending(prev => ({ ...prev, [i]: { value: '', color: '' } }));
  }

  function removeValue(i: number, j: number) {
    setDraft(prev => prev.map((o, idx) => (idx === i ? { ...o, values: o.values.filter((_, k) => k !== j) } : o)));
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    setNotice('');
    const res = await fetch(`/api/admin/products/${productId}/options`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ options: draft }),
    }).then(r => r.json());
    setSaving(false);

    if (!res.success) {
      setError(res.error ?? 'Failed to save');
      return;
    }
    setOptions(res.data.options);
    setDraft(res.data.options);
    setVariants(res.data.variants);
    setPending({});
    setNotice('Saved');
    setTimeout(() => setNotice(''), 2500);
    onChanged();
  }

  async function updateStock(id: string, qty: number) {
    setError('');
    const res = await fetch(`/api/admin/products/${productId}/variants/${id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ stock_quantity: qty }),
    }).then(r => r.json());

    if (!res.success) {
      setError(res.error ?? 'Failed to update stock');
      return false;
    }
    setVariants(prev => prev.map(v => (v.id === id ? { ...v, ...res.data } : v)));
    onChanged();
    return true;
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-neutral-500">
        Optional. Add types like Color or Size and their options. Every combination gets its own stock. The product&apos;s
        stock becomes the total of all combinations.
      </p>

      {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">✓ {notice}</p>}

      <div className="space-y-3">
        {draft.map((opt, i) => (
          <div key={i} className="rounded border border-neutral-200 p-3">
            <div className="mb-3 flex items-center gap-2">
              <input
                value={opt.name}
                onChange={e => renameType(i, e.target.value)}
                placeholder="Type, e.g. Size"
                className={`${inputClass} flex-1`}
              />
              <button
                onClick={() => removeType(i)}
                className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-red-500 hover:text-red-500"
              >
                Remove type
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              {opt.values.length === 0 && <span className="text-xs text-neutral-400">No options yet</span>}
              {opt.values.map((v, j) => (
                <span
                  key={j}
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 py-1 pl-2.5 pr-1.5 text-sm"
                >
                  {v.color_hex && (
                    <span className="h-4 w-4 rounded-full border border-neutral-200" style={{ background: v.color_hex }} />
                  )}
                  {v.value}
                  <button
                    onClick={() => removeValue(i, j)}
                    aria-label={`Remove ${v.value}`}
                    className="px-1 text-neutral-400 hover:text-red-500"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                value={pending[i]?.value ?? ''}
                onChange={e => setPendingField(i, { value: e.target.value })}
                onKeyDown={e => {
                  if (e.key === 'Enter') addValue(i);
                }}
                placeholder="Option, e.g. M"
                className={`${inputClass} flex-1`}
              />
              <input
                type="color"
                value={pending[i]?.color || '#ffffff'}
                onChange={e => setPendingField(i, { color: e.target.value })}
                title="Optional color"
                className="h-8.5 w-10 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
              />
              {pending[i]?.color && (
                <button
                  onClick={() => setPendingField(i, { color: '' })}
                  className="text-xs text-red-500"
                  aria-label="Clear color"
                >
                  ✕
                </button>
              )}
              <button
                onClick={() => addValue(i)}
                className="rounded border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:border-neutral-900"
              >
                + Add
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <button
          onClick={addType}
          disabled={draft.length >= MAX_TYPES}
          className="rounded border border-neutral-300 px-3 py-2 text-sm text-neutral-700 hover:border-neutral-900 disabled:opacity-50"
        >
          + Add variant type
        </button>
        <button
          onClick={handleSave}
          disabled={!dirty || saving}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save types'}
        </button>
      </div>

      <p className="text-xs text-neutral-500">
        Adding options keeps the stock you already entered. Removing or renaming an option deletes its combinations and their
        stock.
      </p>

      {dirty && variants.length > 0 && (
        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
          Save the types above to update the combinations.
        </p>
      )}

      {!dirty && variants.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-600">Stock per combination</p>
          <div className="overflow-hidden rounded border border-neutral-200">
            {variants.map(v => (
              <div key={v.id} className="flex items-center gap-3 border-b border-neutral-100 px-3 py-2 last:border-b-0">
                <span className="min-w-0 flex-1 truncate text-sm text-neutral-900">{v.name}</span>
                <input
                  key={`${v.id}-${v.stock_quantity}`}
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={v.stock_quantity}
                  onBlur={async e => {
                    const qty = Number(e.target.value);
                    if (qty === v.stock_quantity) return;
                    if (!Number.isInteger(qty) || qty < 0) {
                      setError('Stock must be a whole number, 0 or more');
                      e.target.value = String(v.stock_quantity);
                      return;
                    }
                    if (!(await updateStock(v.id, qty))) e.target.value = String(v.stock_quantity);
                  }}
                  className={`${inputClass} w-20 ${v.stock_quantity === 0 ? 'text-red-600' : ''}`}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-right text-xs text-neutral-500">Total stock: {total}</p>
        </div>
      )}
    </div>
  );
}
