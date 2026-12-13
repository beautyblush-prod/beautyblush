/* eslint-disable @next/next/no-img-element */
'use client';

import type { Category } from '@/lib/types';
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
const EMPTY_FORM = { name: '', slug: '', parent_id: '' };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [pageError, setPageError] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Add / edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete modal
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    const res = await request<Category[]>('/api/admin/categories');
    if (res.success && res.data) {
      setCategories(res.data);
      setPageError('');
    } else {
      setPageError(res.error ?? 'Failed to load categories');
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

  const parents = categories.filter(c => !c.parent_id);
  const childrenOf = (id: string) => categories.filter(c => c.parent_id === id);

  // ── Add / edit ─────────────────────────────
  function openAdd(parentId = '') {
    setEditing(null);
    setForm({ ...EMPTY_FORM, parent_id: parentId });
    setImageFile(null);
    setImagePreview(null);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, parent_id: cat.parent_id ?? '' });
    setImageFile(null);
    setImagePreview(cat.image_url ?? null);
    setFormError('');
    setModalOpen(true);
  }

  function handleNameChange(name: string) {
    setForm(f => ({ ...f, name, slug: editing ? f.slug : slugify(name) }));
  }

  function handleImagePick(file: File | undefined) {
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleImageRemove() {
    setImageFile(null);
    setImagePreview(null);
  }

  async function handleSave() {
    const name = form.name.trim();
    if (!name) {
      setFormError('Name is required');
      return;
    }
    setSaving(true);
    setFormError('');

    // null when the image was removed or never set
    let imageUrl: string | null = imagePreview && !imageFile ? (editing?.image_url ?? null) : null;

    if (imageFile) {
      const fd = new FormData();
      fd.append('file', imageFile);
      fd.append('folder', 'categories');
      const up = await request<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      if (!up.success || !up.data) {
        setFormError(up.error ?? 'Image upload failed');
        setSaving(false);
        return;
      }
      imageUrl = up.data.url;
    }

    const payload = {
      name,
      slug: form.slug.trim() || name,
      parent_id: form.parent_id || null,
      image_url: imageUrl,
    };

    const res = await request(editing ? `/api/admin/categories/${editing.id}` : '/api/admin/categories', {
      method: editing ? 'PUT' : 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    });

    if (!res.success) {
      setFormError(res.error ?? 'Failed to save');
      setSaving(false);
      return;
    }

    if (payload.parent_id) setExpanded(prev => new Set(prev).add(payload.parent_id as string));
    setModalOpen(false);
    setSaving(false);
    await load();
    showNotice(editing ? 'Category updated' : 'Category added');
  }

  // ── Active toggle / delete ─────────────────
  async function toggleActive(cat: Category) {
    const res = await request(`/api/admin/categories/${cat.id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ is_active: !cat.is_active }),
    });
    if (!res.success) setPageError(res.error ?? 'Failed to update');
    await load();
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteError('');
    const res = await request(`/api/admin/categories/${deleting.id}`, { method: 'DELETE' });
    if (!res.success) {
      setDeleteError(res.error ?? 'Failed to delete');
      return;
    }
    setDeleting(null);
    await load();
    showNotice('Category deleted');
  }

  // ── Drag to reorder (same level only) ──────
  async function handleDrop(e: React.DragEvent, target: Category) {
    e.preventDefault();
    setDragOverId(null);

    const dragged = categories.find(c => c.id === e.dataTransfer.getData('text/plain'));
    if (!dragged || dragged.id === target.id) return;
    if ((dragged.parent_id ?? null) !== (target.parent_id ?? null)) return;

    const siblings = categories.filter(c => (c.parent_id ?? null) === (target.parent_id ?? null));
    const next = [...siblings];
    const [moved] = next.splice(
      next.findIndex(c => c.id === dragged.id),
      1,
    );
    next.splice(
      next.findIndex(c => c.id === target.id),
      0,
      moved,
    );

    const order = new Map(next.map((c, i) => [c.id, i + 1]));
    setCategories(prev =>
      prev
        .map(c => (order.has(c.id) ? { ...c, display_order: order.get(c.id)! } : c))
        .sort((a, b) => a.display_order - b.display_order),
    );

    const results = await Promise.all(
      next.map((c, i) =>
        request(`/api/admin/categories/${c.id}`, {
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

  // ── Row ────────────────────────────────────
  function renderRow(cat: Category, isChild: boolean) {
    const subs = isChild ? [] : childrenOf(cat.id);
    const isOpen = expanded.has(cat.id);

    return (
      <div
        key={cat.id}
        draggable
        onDragStart={e => e.dataTransfer.setData('text/plain', cat.id)}
        onDragOver={e => {
          e.preventDefault();
          setDragOverId(cat.id);
        }}
        onDragLeave={() => setDragOverId(null)}
        onDrop={e => handleDrop(e, cat)}
        className={`flex items-center gap-3 border-b border-neutral-100 px-4 py-3 ${
          isChild ? 'bg-neutral-50 pl-10' : 'bg-white'
        } ${dragOverId === cat.id ? 'bg-neutral-200!' : ''}`}
      >
        <span className="cursor-grab select-none text-neutral-400">⠿</span>

        {isChild ? (
          <span className="w-4" />
        ) : (
          <button
            onClick={() =>
              setExpanded(prev => {
                const next = new Set(prev);
                if (next.has(cat.id)) next.delete(cat.id);
                else next.add(cat.id);
                return next;
              })
            }
            className={`w-4 text-xs text-neutral-400 transition-transform ${isOpen ? 'rotate-90' : ''}`}
            aria-label="Toggle subcategories"
          >
            ▶
          </button>
        )}

        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-200 bg-neutral-100">
          {cat.image_url ? (
            <img src={cat.image_url} alt={cat.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs text-neutral-400">—</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-neutral-900">{cat.name}</p>
          <p className="truncate text-xs text-neutral-500">
            /{cat.slug}
            {!isChild && ` · ${subs.length} subcategor${subs.length === 1 ? 'y' : 'ies'}`}
          </p>
        </div>

        <button
          onClick={() => toggleActive(cat)}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            cat.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {cat.is_active ? 'Active' : 'Hidden'}
        </button>

        <div className="flex shrink-0 gap-2">
          {!isChild && (
            <button
              onClick={() => openAdd(cat.id)}
              className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-green-600 hover:text-green-600"
            >
              + Sub
            </button>
          )}
          <button
            onClick={() => openEdit(cat)}
            className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-neutral-900 hover:text-neutral-900"
          >
            Edit
          </button>
          <button
            onClick={() => {
              setDeleting(cat);
              setDeleteError('');
            }}
            className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-red-500 hover:text-red-500"
          >
            Delete
          </button>
        </div>
      </div>
    );
  }

  const editingHasChildren = editing ? childrenOf(editing.id).length > 0 : false;
  const inputClass = 'w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';
  const labelClass = 'mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600';

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Categories</h2>
          <p className="text-xs text-neutral-500">{parents.length} categories · drag ⠿ to reorder within a level</p>
        </div>
        <button
          onClick={() => openAdd()}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Add Category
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
        ) : parents.length === 0 ? (
          <div className="p-10 text-center">
            <p className="mb-3 text-sm text-neutral-500">No categories yet</p>
            <button onClick={() => openAdd()} className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
              Add First Category
            </button>
          </div>
        ) : (
          parents.map(cat => (
            <div key={cat.id}>
              {renderRow(cat, false)}
              {expanded.has(cat.id) &&
                (childrenOf(cat.id).length === 0 ? (
                  <p className="border-b border-neutral-100 bg-neutral-50 py-3 pl-16 text-xs text-neutral-500">
                    No subcategories yet
                  </p>
                ) : (
                  childrenOf(cat.id).map(sub => renderRow(sub, true))
                ))}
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
              <h3 className="text-base font-semibold text-neutral-900">{editing ? 'Edit Category' : 'Add Category'}</h3>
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
                  placeholder="e.g. Eye Makeup"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Slug</label>
                <input
                  value={form.slug}
                  onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                  placeholder="e.g. eye-makeup"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Parent category</label>
                <select
                  value={form.parent_id}
                  onChange={e => setForm(f => ({ ...f, parent_id: e.target.value }))}
                  disabled={editingHasChildren}
                  className={`${inputClass} disabled:bg-neutral-100`}
                >
                  <option value="">None (top level)</option>
                  {parents
                    .filter(p => p.id !== editing?.id)
                    .map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
                {editingHasChildren && (
                  <p className="mt-1 text-xs text-neutral-500">
                    This category has subcategories, so it must stay top level.
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass}>Image (optional)</label>
                <label className="flex min-h-25 cursor-pointer items-center justify-center overflow-hidden rounded border-2 border-dashed border-neutral-300 hover:border-neutral-900">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="h-25 w-full object-cover" />
                  ) : (
                    <span className="p-4 text-xs text-neutral-500">Click to upload (JPG, PNG, WebP, max 4 MB)</span>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={e => handleImagePick(e.target.files?.[0])}
                  />
                </label>
                {imagePreview && (
                  <button onClick={handleImageRemove} className="mt-1 text-xs text-red-500">
                    ✕ Remove image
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
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Category'}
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
            <p className="mb-4 text-sm text-neutral-500">Products in this category will be left without a category.</p>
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
