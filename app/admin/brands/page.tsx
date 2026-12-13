/* eslint-disable @next/next/no-img-element */
'use client';

import type { Brand } from '@/lib/types';
import { slugify } from '@/lib/utils';
import { useCallback, useEffect, useState } from 'react';

interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function request<T = unknown>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(url, init);
  return res.json();
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const EMPTY_FORM = { name: '', slug: '' };

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [pageError, setPageError] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Add / edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete modal
  const [deleting, setDeleting] = useState<Brand | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    const res = await request<Brand[]>('/api/admin/brands');
    if (res.success && res.data) {
      setBrands(res.data);
      setPageError('');
    } else {
      setPageError(res.error ?? 'Failed to load brands');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function showNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  }

  // ── Add / edit ─────────────────────────────
  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setLogoFile(null);
    setLogoPreview(null);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(brand: Brand) {
    setEditing(brand);
    setForm({ name: brand.name, slug: brand.slug });
    setLogoFile(null);
    setLogoPreview(brand.logo_url ?? null);
    setFormError('');
    setModalOpen(true);
  }

  function handleNameChange(name: string) {
    setForm(f => ({ ...f, name, slug: editing ? f.slug : slugify(name) }));
  }

  function handleLogoPick(file: File | undefined) {
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  async function handleSave() {
    const name = form.name.trim();
    if (!name) {
      setFormError('Name is required');
      return;
    }
    setSaving(true);
    setFormError('');

    // null when the logo was removed or never set
    let logoUrl: string | null = logoPreview && !logoFile ? (editing?.logo_url ?? null) : null;

    if (logoFile) {
      const fd = new FormData();
      fd.append('file', logoFile);
      fd.append('folder', 'brands');
      const up = await request<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      if (!up.success || !up.data) {
        setFormError(up.error ?? 'Logo upload failed');
        setSaving(false);
        return;
      }
      logoUrl = up.data.url;
    }

    const res = await request(editing ? `/api/admin/brands/${editing.id}` : '/api/admin/brands', {
      method: editing ? 'PUT' : 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ name, slug: form.slug.trim() || name, logo_url: logoUrl }),
    });

    if (!res.success) {
      setFormError(res.error ?? 'Failed to save');
      setSaving(false);
      return;
    }

    setModalOpen(false);
    setSaving(false);
    await load();
    showNotice(editing ? 'Brand updated' : 'Brand added');
  }

  // ── Active toggle / delete ─────────────────
  async function toggleActive(brand: Brand) {
    const res = await request(`/api/admin/brands/${brand.id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ is_active: !brand.is_active }),
    });
    if (!res.success) setPageError(res.error ?? 'Failed to update');
    await load();
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteError('');
    const res = await request(`/api/admin/brands/${deleting.id}`, { method: 'DELETE' });
    if (!res.success) {
      setDeleteError(res.error ?? 'Failed to delete');
      return;
    }
    setDeleting(null);
    await load();
    showNotice('Brand deleted');
  }

  // ── Drag to reorder ────────────────────────
  async function handleDrop(e: React.DragEvent, target: Brand) {
    e.preventDefault();
    setDragOverId(null);

    const draggedId = e.dataTransfer.getData('text/plain');
    if (!draggedId || draggedId === target.id) return;

    const next = [...brands];
    const from = next.findIndex(b => b.id === draggedId);
    const to = next.findIndex(b => b.id === target.id);
    if (from === -1 || to === -1) return;
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setBrands(next);

    const results = await Promise.all(
      next.map((b, i) =>
        request(`/api/admin/brands/${b.id}`, {
          method: 'PUT',
          headers: JSON_HEADERS,
          body: JSON.stringify({ display_order: i + 1 }),
        }),
      ),
    );
    if (results.some(r => !r.success)) {
      setPageError('Failed to save order');
      await load();
    } else {
      showNotice('Order saved');
    }
  }

  const inputClass = 'w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';
  const labelClass = 'mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600';

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Brands</h2>
          <p className="text-xs text-neutral-500">{brands.length} brands · drag ⠿ to reorder</p>
        </div>
        <button
          onClick={openAdd}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Add Brand
        </button>
      </div>

      {notice && (
        <p className="mb-4 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">✓ {notice}</p>
      )}
      {pageError && (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{pageError}</p>
      )}

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {loading ? (
          <p className="p-10 text-center text-sm text-neutral-500">Loading...</p>
        ) : brands.length === 0 ? (
          <div className="p-10 text-center">
            <p className="mb-3 text-sm text-neutral-500">No brands yet</p>
            <button onClick={openAdd} className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
              Add First Brand
            </button>
          </div>
        ) : (
          brands.map(brand => (
            <div
              key={brand.id}
              draggable
              onDragStart={e => e.dataTransfer.setData('text/plain', brand.id)}
              onDragOver={e => {
                e.preventDefault();
                setDragOverId(brand.id);
              }}
              onDragLeave={() => setDragOverId(null)}
              onDrop={e => handleDrop(e, brand)}
              className={`flex items-center gap-3 border-b border-neutral-100 px-4 py-3 ${
                dragOverId === brand.id ? 'bg-neutral-200' : 'bg-white'
              }`}
            >
              <span className="cursor-grab select-none text-neutral-400">⠿</span>

              <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-200 bg-neutral-50">
                {brand.logo_url ? (
                  <img src={brand.logo_url} alt={brand.name} className="h-full w-full object-contain" />
                ) : (
                  <span className="text-xs text-neutral-400">—</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-neutral-900">{brand.name}</p>
                <p className="truncate text-xs text-neutral-500">/{brand.slug}</p>
              </div>

              <button
                onClick={() => toggleActive(brand)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  brand.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}
              >
                {brand.is_active ? 'Active' : 'Hidden'}
              </button>

              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => openEdit(brand)}
                  className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-neutral-900 hover:text-neutral-900"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    setDeleting(brand);
                    setDeleteError('');
                  }}
                  className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-red-500 hover:text-red-500"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4"
          onClick={e => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <h3 className="text-base font-semibold text-neutral-900">{editing ? 'Edit Brand' : 'Add Brand'}</h3>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-900">
                ✕
              </button>
            </div>

            <div className="space-y-4 p-5">
              {formError && (
                <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</p>
              )}

              <div>
                <label className={labelClass}>Name *</label>
                <input
                  value={form.name}
                  onChange={e => handleNameChange(e.target.value)}
                  placeholder="e.g. Maybelline"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Slug</label>
                <input
                  value={form.slug}
                  onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                  placeholder="e.g. maybelline"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Logo (optional)</label>
                <label className="flex min-h-25 cursor-pointer items-center justify-center overflow-hidden rounded border-2 border-dashed border-neutral-300 hover:border-neutral-900">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Preview" className="h-25 w-full object-contain" />
                  ) : (
                    <span className="p-4 text-xs text-neutral-500">Click to upload (JPG, PNG, WebP, max 4 MB)</span>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={e => handleLogoPick(e.target.files?.[0])}
                  />
                </label>
                {logoPreview && (
                  <button
                    onClick={() => {
                      setLogoFile(null);
                      setLogoPreview(null);
                    }}
                    className="mt-1 text-xs text-red-500"
                  >
                    ✕ Remove logo
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-neutral-200 px-5 py-4">
              <button
                onClick={() => setModalOpen(false)}
                className="rounded border border-neutral-300 px-4 py-2 text-sm text-neutral-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Brand'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete modal */}
      {deleting && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 text-center">
            <h3 className="mb-2 text-base font-semibold text-neutral-900">Delete “{deleting.name}”?</h3>
            <p className="mb-4 text-sm text-neutral-500">Products of this brand will be left without a brand.</p>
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
