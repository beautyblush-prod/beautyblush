'use client';

import type { Brand, Category, Product } from '@/lib/types';
import { slugify } from '@/lib/utils';
import { useEffect, useMemo, useState } from 'react';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const inputClass = 'w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';
const labelClass = 'mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600';

interface Props {
  product: Product | null; // null until the first save
  categories: Category[];
  onSaved: (product: Product) => void;
  onCancel: () => void;
  hasVariants: boolean;
}

export default function ProductDetailsForm({ product, categories, onSaved, onCancel, hasVariants }: Props) {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [form, setForm] = useState({
    name: product?.name ?? '',
    slug: product?.slug ?? '',
    description: product?.description ?? '',
    category_id: product?.category_id ?? '',
    brand_id: product?.brand_id ?? '',
    price: product ? String(product.price) : '',
    discount_percent: product ? String(product.discount_percent) : '0',
    stock_quantity: product ? String(product.stock_quantity) : '0',
    is_featured: product?.is_featured ?? false,
    is_active: product?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/admin/brands')
      .then(r => r.json())
      .then(json => {
        if (json.success) setBrands(json.data);
      });
  }, []);

  // "Makeup" and "Makeup › Lips" style options
  const categoryOptions = useMemo(() => {
    const parents = categories.filter(c => !c.parent_id);
    return parents.flatMap(p => [
      { id: p.id, label: p.name },
      ...categories.filter(c => c.parent_id === p.id).map(c => ({ id: c.id, label: `${p.name} › ${c.name}` })),
    ]);
  }, [categories]);

  function handleNameChange(name: string) {
    setForm(f => ({ ...f, name, slug: product ? f.slug : slugify(name) }));
  }

  async function handleSave() {
    setError('');
    setMessage('');

    const name = form.name.trim();
    const price = Number(form.price);
    const discount = Number(form.discount_percent || 0);

    if (!name) {
      setError('Name is required');
      return;
    }
    if (form.price.trim() === '' || !Number.isFinite(price) || price < 0) {
      setError('Enter a valid price');
      return;
    }
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      setError('Discount must be between 0 and 100');
      return;
    }
    const stock = Number(form.stock_quantity || 0);
    if (!Number.isInteger(stock) || stock < 0) {
      setError('Stock must be a whole number, 0 or more');
      return;
    }

    setSaving(true);
    const payload = {
      name,
      slug: form.slug.trim() || undefined,
      description: form.description,
      brand_id: form.brand_id || null,
      category_id: form.category_id || null,
      price,
      discount_percent: discount,
      stock_quantity: stock,
      is_featured: form.is_featured,
      is_active: form.is_active,
    };

    const res = await fetch(product ? `/api/admin/products/${product.id}` : '/api/admin/products', {
      method: product ? 'PUT' : 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setSaving(false);

    if (!json.success) {
      setError(json.error ?? 'Failed to save');
      return;
    }
    setMessage(product ? 'Changes saved' : 'Product added. Images and Variants are now unlocked.');
    onSaved(json.data);
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      {message && (
        <p className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">✓ {message}</p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Name *</label>
          <input
            value={form.name}
            onChange={e => handleNameChange(e.target.value)}
            placeholder="e.g. Velvet Matte Lipstick"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Slug</label>
          <input
            value={form.slug}
            onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
            placeholder="velvet-matte-lipstick"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Category</label>
          <select
            value={form.category_id}
            onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}
            className={inputClass}
          >
            <option value="">No category</option>
            {categoryOptions.map(c => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Brand</label>
          <select
            value={form.brand_id}
            onChange={e => setForm(f => ({ ...f, brand_id: e.target.value }))}
            className={inputClass}
          >
            <option value="">No brand</option>
            {brands.map(b => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Price (PKR) *</label>
          <input
            type="number"
            min="0"
            value={form.price}
            onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
            placeholder="0"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Discount %</label>
          <input
            type="number"
            min="0"
            max="100"
            value={form.discount_percent}
            onChange={e => setForm(f => ({ ...f, discount_percent: e.target.value }))}
            placeholder="0"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Stock quantity</label>
        <input
          type="number"
          min="0"
          step="1"
          value={form.stock_quantity}
          onChange={e => setForm(f => ({ ...f, stock_quantity: e.target.value }))}
          placeholder="0"
          disabled={hasVariants}
          className={`${inputClass} disabled:bg-neutral-100 disabled:text-neutral-500`}
        />
        {hasVariants && (
          <p className="mt-1 text-xs text-neutral-500">Total of the variants. Change it in the Variants tab.</p>
        )}
      </div>

      <div>
        <label className={labelClass}>Description</label>
        <textarea
          rows={6}
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          placeholder="Product description..."
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={e => setForm(f => ({ ...f, is_featured: e.target.checked }))}
          />
          Featured
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
          />
          Active (visible in store)
        </label>
      </div>

      <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
        <button onClick={onCancel} className="rounded border border-neutral-300 px-4 py-2 text-sm text-neutral-700">
          {product ? 'Close' : 'Cancel'}
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {saving ? 'Saving...' : product ? 'Save Changes' : 'Add Product'}
        </button>
      </div>
    </div>
  );
}
