/* eslint-disable @next/next/no-img-element */
'use client';

import type { PromoBanner } from '@/lib/types';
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
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 4 * 1024 * 1024;

function linkProblem(link: string): string {
  const l = link.trim();
  if (l && !l.startsWith('/') && !l.startsWith('http')) return 'Link must start with / or http';
  return '';
}

export default function AdminPromoBannersPage() {
  const [items, setItems] = useState<PromoBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [pageError, setPageError] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Add modal
  const [modalOpen, setModalOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit link modal
  const [editing, setEditing] = useState<PromoBanner | null>(null);
  const [editLink, setEditLink] = useState('');
  const [editError, setEditError] = useState('');

  // Delete modal
  const [deleting, setDeleting] = useState<PromoBanner | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    const res = await request<PromoBanner[]>('/api/admin/promo-banners');
    if (res.success && res.data) {
      setItems(res.data);
      setPageError('');
    } else {
      setPageError(res.error ?? 'Failed to load promo banners');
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

  // ── Add ────────────────────────────────────
  function openAdd() {
    setImageFile(null);
    setImagePreview(null);
    setLinkUrl('');
    setIsActive(true);
    setFormError('');
    setModalOpen(true);
  }

  function handleImagePick(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError('Only JPG, PNG or WebP');
      return;
    }
    if (file.size > MAX_SIZE) {
      setFormError('Image must be under 4 MB');
      return;
    }
    setFormError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSave() {
    if (!imageFile) {
      setFormError('Pick an image');
      return;
    }
    const problem = linkProblem(linkUrl);
    if (problem) {
      setFormError(problem);
      return;
    }
    setSaving(true);
    setFormError('');

    const fd = new FormData();
    fd.append('file', imageFile);
    fd.append('folder', 'banners');
    const up = await request<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
    if (!up.success || !up.data) {
      setFormError(up.error ?? 'Image upload failed');
      setSaving(false);
      return;
    }

    const res = await request('/api/admin/promo-banners', {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ image_url: up.data.url, link_url: linkUrl, is_active: isActive }),
    });
    if (!res.success) {
      setFormError(res.error ?? 'Failed to save');
      setSaving(false);
      return;
    }

    setModalOpen(false);
    setSaving(false);
    await load();
    showNotice('Promo banner added');
  }

  // ── Edit link ──────────────────────────────
  async function handleEditLink() {
    if (!editing) return;
    const problem = linkProblem(editLink);
    if (problem) {
      setEditError(problem);
      return;
    }
    const res = await request(`/api/admin/promo-banners/${editing.id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ link_url: editLink }),
    });
    if (!res.success) {
      setEditError(res.error ?? 'Failed to save');
      return;
    }
    setEditing(null);
    await load();
    showNotice('Link updated');
  }

  // ── Active toggle / delete ─────────────────
  async function toggleActive(item: PromoBanner) {
    const res = await request(`/api/admin/promo-banners/${item.id}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ is_active: !item.is_active }),
    });
    if (!res.success) setPageError(res.error ?? 'Failed to update');
    await load();
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteError('');
    const res = await request(`/api/admin/promo-banners/${deleting.id}`, { method: 'DELETE' });
    if (!res.success) {
      setDeleteError(res.error ?? 'Failed to delete');
      return;
    }
    setDeleting(null);
    await load();
    showNotice('Promo banner deleted');
  }

  // ── Drag to reorder ────────────────────────
  async function handleDrop(e: React.DragEvent, target: PromoBanner) {
    e.preventDefault();
    setDragOverId(null);

    const draggedId = e.dataTransfer.getData('text/plain');
    if (!draggedId || draggedId === target.id) return;

    const next = [...items];
    const from = next.findIndex(b => b.id === draggedId);
    const to = next.findIndex(b => b.id === target.id);
    if (from === -1 || to === -1) return;
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);

    const results = await Promise.all(
      next.map((b, i) =>
        request(`/api/admin/promo-banners/${b.id}`, {
          method: 'PUT',
          headers: JSON_HEADERS,
          body: JSON.stringify({ display_order: i }),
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

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Promo Banners</h2>
          <p className="text-xs text-neutral-500">
            {items.length} promo{items.length === 1 ? '' : 's'} · drag ⠿ to reorder · only active ones show on the homepage ·
            use the same size for all (1200 x 600 px)
          </p>
        </div>
        <button
          onClick={openAdd}
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Add Promo Banner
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
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="mb-3 text-sm text-neutral-500">No promo banners yet</p>
            <button onClick={openAdd} className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
              Add First Promo Banner
            </button>
          </div>
        ) : (
          items.map(item => (
            <div
              key={item.id}
              draggable
              onDragStart={e => e.dataTransfer.setData('text/plain', item.id)}
              onDragOver={e => {
                e.preventDefault();
                setDragOverId(item.id);
              }}
              onDragLeave={() => setDragOverId(null)}
              onDrop={e => handleDrop(e, item)}
              className={`flex items-center gap-4 border-b border-neutral-100 px-4 py-3 ${
                dragOverId === item.id ? 'bg-neutral-200' : 'bg-white'
              }`}
            >
              <span className="cursor-grab select-none text-neutral-400">⠿</span>

              <div className="h-20 w-40 shrink-0 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
                <img
                  src={item.image_url}
                  alt="Promo"
                  draggable={false}
                  className={`h-full w-full object-cover ${item.is_active ? '' : 'opacity-50'}`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-wide text-neutral-500">Link</p>
                <p className="truncate text-sm text-neutral-800">{item.link_url || 'No link'}</p>
              </div>

              <button
                onClick={() => {
                  setEditing(item);
                  setEditLink(item.link_url ?? '');
                  setEditError('');
                }}
                className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-neutral-900 hover:text-neutral-900"
              >
                Edit link
              </button>

              <button
                onClick={() => toggleActive(item)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  item.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}
              >
                {item.is_active ? 'Active' : 'Hidden'}
              </button>

              <button
                onClick={() => {
                  setDeleting(item);
                  setDeleteError('');
                }}
                className="rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:border-red-500 hover:text-red-500"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4"
          onClick={e => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <h3 className="text-base font-semibold text-neutral-900">Add Promo Banner</h3>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-900">
                ✕
              </button>
            </div>

            <div className="space-y-4 p-5">
              {formError && (
                <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</p>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600">Image *</label>
                <label className="flex min-h-32 cursor-pointer items-center justify-center overflow-hidden rounded border-2 border-dashed border-neutral-300 hover:border-neutral-900">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="max-h-48 w-full object-cover" />
                  ) : (
                    <span className="p-4 text-center text-xs text-neutral-500">
                      Click to upload (JPG, PNG, WebP, max 4 MB)
                      <br />
                      Landscape 2:1, like 1200 x 600 px
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={e => {
                      handleImagePick(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {imagePreview && (
                  <button
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="mt-1 text-xs text-red-500"
                  >
                    ✕ Remove image
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-600">
                  Link (optional)
                </label>
                <input
                  value={linkUrl}
                  onChange={e => setLinkUrl(e.target.value)}
                  placeholder="/products?category=makeup"
                  className="w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
                <p className="mt-1 text-xs text-neutral-500">Where the image opens when clicked. Leave empty for no link.</p>
              </div>

              <label className="flex items-center gap-2 text-sm text-neutral-700">
                <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
                Show on homepage
              </label>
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
                disabled={saving || !imageFile}
                className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Add Promo Banner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit link modal */}
      {editing && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4"
          onClick={e => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <div className="w-full max-w-md rounded-lg bg-white p-6">
            <h3 className="mb-4 text-base font-semibold text-neutral-900">Edit Link</h3>
            {editError && (
              <p className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{editError}</p>
            )}
            <input
              value={editLink}
              onChange={e => setEditLink(e.target.value)}
              placeholder="/products?category=makeup"
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            />
            <p className="mt-1 text-xs text-neutral-500">Leave empty to remove the link.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setEditing(null)}
                className="rounded border border-neutral-300 px-4 py-2 text-sm text-neutral-700"
              >
                Cancel
              </button>
              <button
                onClick={handleEditLink}
                className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete modal */}
      {deleting && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 text-center">
            <h3 className="mb-2 text-base font-semibold text-neutral-900">Delete this promo banner?</h3>
            <p className="mb-4 text-sm text-neutral-500">The image is permanently removed.</p>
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
