/* eslint-disable @next/next/no-img-element */
'use client';

import type { Category, Product } from '@/lib/types';
import { finalPrice } from '@/lib/types';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ProductModal from './_components/ProductModal';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [notice, setNotice] = useState('');
  const [pageError, setPageError] = useState('');
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [modal, setModal] = useState<{ product: Product | null } | null>(null);

  const load = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([fetch('/api/admin/products'), fetch('/api/admin/categories')]);
      const [prodJson, catJson] = await Promise.all([prodRes.json(), catRes.json()]);
      if (!prodJson.success) throw new Error(prodJson.error);
      if (!catJson.success) throw new Error(catJson.error);
      setProducts(prodJson.data);
      setCategories(catJson.data);
      setPageError('');
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function showNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  }

  const categoryById = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
  const parents = categories.filter(c => !c.parent_id);

  function categoryLabel(product: Product) {
    const cat = product.category_id ? categoryById.get(product.category_id) : null;
    if (!cat) return '—';
    const parent = cat.parent_id ? categoryById.get(cat.parent_id) : null;
    return parent ? `${parent.name} › ${cat.name}` : cat.name;
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const ids = categoryFilter
      ? new Set([categoryFilter, ...categories.filter(c => c.parent_id === categoryFilter).map(c => c.id)])
      : null;

    return products.filter(p => {
      const matchesSearch = !q || p.name.toLowerCase().includes(q) || (p.brand?.name ?? '').toLowerCase().includes(q);
      const matchesCategory = !ids || (p.category_id !== null && ids.has(p.category_id));
      return matchesSearch && matchesCategory;
    });
  }, [products, categories, search, categoryFilter]);

  async function patchProduct(id: string, body: Partial<Pick<Product, 'is_active' | 'is_in_stock'>>) {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!json.success) {
      setPageError(json.error ?? 'Failed to update');
      return;
    }
    setPageError('');
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, ...body } : p)));
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteError('');
    const res = await fetch(`/api/admin/products/${deleting.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) {
      setDeleteError(json.error ?? 'Failed to delete');
      return;
    }
    setProducts(prev => prev.filter(p => p.id !== deleting.id));
    setDeleting(null);
    showNotice('Product deleted');
  }

  function firstImage(product: Product) {
    const images = [...(product.product_images ?? [])].sort((a, b) => a.display_order - b.display_order);
    return images[0]?.image_url ?? null;
  }

  const money = (n: number) => `PKR ${Number(n).toLocaleString('en-PK')}`;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Products</h2>
          <p className="text-xs text-neutral-500">
            {filtered.length} of {products.length} product{products.length === 1 ? '' : 's'}
          </p>
        </div>
        <button
          onClick={() => setModal({ product: null })}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Add Product
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by product or brand..."
          className="w-full max-w-xs rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
        >
          <option value="">All categories</option>
          {parents.map(p => (
            <optgroup key={p.id} label={p.name}>
              <option value={p.id}>All {p.name}</option>
              {categories
                .filter(c => c.parent_id === p.id)
                .map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {notice && (
        <p className="mb-4 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">✓ {notice}</p>
      )}
      {pageError && (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{pageError}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full min-w-190 text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-neutral-500">
                  Loading...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-neutral-500">
                  {products.length === 0 ? 'No products yet' : 'No products match your filters'}
                </td>
              </tr>
            ) : (
              filtered.map(product => {
                const image = firstImage(product);
                const hasDiscount = product.discount_percent > 0;
                return (
                  <tr key={product.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-11 shrink-0 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
                          {image && <img src={image} alt={product.name} className="h-full w-full object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-neutral-900">{product.name}</p>
                          <p className="truncate text-xs text-neutral-500">{product.brand?.name ?? 'No brand'}</p>
                          {product.is_featured && (
                            <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-neutral-600">{categoryLabel(product)}</td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-neutral-900">
                        {money(finalPrice(product.price, product.discount_percent))}
                      </p>
                      {hasDiscount && (
                        <p className="text-xs text-neutral-500">
                          <span className="line-through">{money(product.price)}</span>
                          <span className="ml-1 font-medium text-rose-600">-{product.discount_percent}%</span>
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <button
                        onClick={() => patchProduct(product.id, { is_in_stock: !product.is_in_stock })}
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          product.is_in_stock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {product.is_in_stock ? 'In stock' : 'Out of stock'}
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <button
                        onClick={() => patchProduct(product.id, { is_active: !product.is_active })}
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          product.is_active ? 'bg-green-100 text-green-700' : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
                        {product.is_active ? 'Active' : 'Hidden'}
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setModal({ product })}
                          className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-neutral-900 hover:text-neutral-900"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            setDeleting(product);
                            setDeleteError('');
                          }}
                          className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-red-500 hover:text-red-500"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <ProductModal product={modal.product} categories={categories} onClose={() => setModal(null)} onSaved={load} />
      )}

      {deleting && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 text-center">
            <h3 className="mb-2 text-base font-semibold text-neutral-900">Delete “{deleting.name}”?</h3>
            <p className="mb-4 text-sm text-neutral-500">
              This permanently deletes the product, its images and its variants. Past orders keep their own copy of the item.
            </p>
            {deleteError && (
              <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{deleteError}</p>
            )}
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleting(null)}
                className="rounded border border-neutral-300 px-4 py-2 text-sm text-neutral-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="rounded bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
