'use client';

import type { ProductVariant } from '@/lib/types';
import type { Dispatch, SetStateAction } from 'react';
import { useState } from 'react';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const inputClass = 'rounded border border-neutral-300 px-2 py-1.5 text-sm outline-none focus:border-neutral-900';

interface Props {
  productId: string;
  variants: ProductVariant[];
  setVariants: Dispatch<SetStateAction<ProductVariant[]>>;
  onChanged: () => void; // refresh the products list
}

export default function ProductVariants({ productId, variants, setVariants, onChanged }: Props) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('');
  const [stock, setStock] = useState('0');
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const base = `/api/admin/products/${productId}/variants`;
  const total = variants.reduce((sum, v) => sum + v.stock_quantity, 0);

  async function handleAdd() {
    const trimmed = name.trim();
    const qty = Number(stock || 0);
    if (!trimmed) {
      setError('Name is required');
      return;
    }
    if (!Number.isInteger(qty) || qty < 0) {
      setError('Stock must be a whole number, 0 or more');
      return;
    }

    setAdding(true);
    setError('');
    const res = await fetch(base, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ name: trimmed, color_hex: color || null, stock_quantity: qty }),
    }).then(r => r.json());
    setAdding(false);

    if (!res.success) {
      setError(res.error ?? 'Failed to add variant');
      return;
    }
    setVariants(prev => [...prev, res.data]);
    setName('');
    setColor('');
    setStock('0');
    onChanged();
  }

  async function updateVariant(id: string, patch: { name?: string; stock_quantity?: number }) {
    setError('');
    const res = await fetch(`${base}/${id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(patch),
    }).then(r => r.json());

    if (!res.success) {
      setError(res.error ?? 'Failed to update variant');
      return false;
    }
    setVariants(prev => prev.map(v => (v.id === id ? { ...v, ...res.data } : v)));
    onChanged();
    return true;
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError('');
    const res = await fetch(`${base}/${id}`, { method: 'DELETE' }).then(r => r.json());
    setDeletingId(null);

    if (!res.success) {
      setError(res.error ?? 'Failed to delete variant');
      return;
    }
    setVariants(prev => prev.filter(v => v.id !== id));
    onChanged();
  }

  async function handleDrop(e: React.DragEvent, target: ProductVariant) {
    e.preventDefault();
    setDragOverId(null);

    const draggedId = e.dataTransfer.getData('text/plain');
    if (!draggedId || draggedId === target.id) return;

    const from = variants.findIndex(v => v.id === draggedId);
    const to = variants.findIndex(v => v.id === target.id);
    if (from === -1 || to === -1) return;

    const previous = variants;
    const next = [...variants];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setVariants(next.map((v, i) => ({ ...v, display_order: i })));

    const results = await Promise.all(
      next.map((v, i) =>
        fetch(`${base}/${v.id}`, {
          method: 'PUT',
          headers: JSON_HEADERS,
          body: JSON.stringify({ display_order: i }),
        }).then(r => r.json()),
      ),
    );
    if (results.some(r => !r.success)) {
      setVariants(previous);
      setError('Failed to save order');
      return;
    }
    onChanged();
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        Optional. Add shades or sizes if this product comes in more than one. The product&apos;s stock becomes the total of
        its variants. Drag ⠿ to reorder.
      </p>

      {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {variants.length === 0 ? (
        <p className="rounded border border-dashed border-neutral-300 p-4 text-center text-sm text-neutral-500">
          No variants yet
        </p>
      ) : (
        <div className="overflow-hidden rounded border border-neutral-200">
          {variants.map(v => (
            <div
              key={v.id}
              draggable
              onDragStart={e => e.dataTransfer.setData('text/plain', v.id)}
              onDragOver={e => {
                e.preventDefault();
                setDragOverId(v.id);
              }}
              onDragLeave={() => setDragOverId(null)}
              onDrop={e => handleDrop(e, v)}
              className={`flex items-center gap-3 border-b border-neutral-100 px-3 py-2 last:border-b-0 ${
                dragOverId === v.id ? 'bg-neutral-200' : 'bg-white'
              }`}
            >
              <span className="cursor-grab select-none text-neutral-400">⠿</span>

              <span
                className="h-6 w-6 shrink-0 rounded-full border border-neutral-200"
                style={{ background: v.color_hex ?? 'transparent' }}
                title={v.color_hex ?? 'No color'}
              />

              <input
                key={`${v.id}-${v.name}`}
                defaultValue={v.name}
                onBlur={async e => {
                  const value = e.target.value.trim();
                  if (value === v.name) return;
                  if (!value) {
                    e.target.value = v.name;
                    return;
                  }
                  if (!(await updateVariant(v.id, { name: value }))) e.target.value = v.name;
                }}
                className={`${inputClass} min-w-0 flex-1`}
              />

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
                  if (!(await updateVariant(v.id, { stock_quantity: qty }))) e.target.value = String(v.stock_quantity);
                }}
                className={`${inputClass} w-20 ${v.stock_quantity === 0 ? 'text-red-600' : ''}`}
              />

              <button
                onClick={() => handleDelete(v.id)}
                disabled={deletingId === v.id}
                className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-red-500 hover:text-red-500 disabled:opacity-60"
              >
                {deletingId === v.id ? '…' : 'Delete'}
              </button>
            </div>
          ))}
        </div>
      )}

      {variants.length > 0 && <p className="text-right text-xs text-neutral-500">Total stock: {total}</p>}

      <div className="flex items-end gap-3 border-t border-neutral-200 pt-4">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600">Name</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleAdd();
            }}
            placeholder="e.g. Rosewood"
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600">Color</label>
          <div className="flex items-center gap-1">
            <input
              type="color"
              value={color || '#ffffff'}
              onChange={e => setColor(e.target.value)}
              className="h-8.5 w-10 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
            />
            {color && (
              <button onClick={() => setColor('')} className="text-xs text-red-500" aria-label="Clear color">
                ✕
              </button>
            )}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600">Stock</label>
          <input
            type="number"
            min="0"
            step="1"
            value={stock}
            onChange={e => setStock(e.target.value)}
            className={`${inputClass} w-20`}
          />
        </div>
        <button
          onClick={handleAdd}
          disabled={adding}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {adding ? 'Adding...' : '+ Add'}
        </button>
      </div>
    </div>
  );
}
