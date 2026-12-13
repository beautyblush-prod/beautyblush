/* eslint-disable @next/next/no-img-element */
'use client';

import type { ProductImage } from '@/lib/types';
import type { Dispatch, SetStateAction } from 'react';
import { useState } from 'react';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 4 * 1024 * 1024;

interface Props {
  productId: string;
  images: ProductImage[];
  setImages: Dispatch<SetStateAction<ProductImage[]>>;
  onChanged: () => void; // refresh the products list
}

export default function ProductImages({ productId, images, setImages, onChanged }: Props) {
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError('');
    setUploading(true);

    for (const file of Array.from(files)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`${file.name}: only JPG, PNG or WebP`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        setError(`${file.name}: larger than 4 MB`);
        continue;
      }

      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'products');
      const up = await fetch('/api/admin/upload', { method: 'POST', body: fd }).then(r => r.json());
      if (!up.success) {
        setError(up.error ?? 'Upload failed');
        continue;
      }

      const res = await fetch(`/api/admin/products/${productId}/images`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ image_url: up.data.url }),
      }).then(r => r.json());
      if (!res.success) {
        setError(res.error ?? 'Failed to save image');
        continue;
      }
      setImages(prev => [...prev, res.data]);
    }

    setUploading(false);
    onChanged();
  }

  async function handleDelete(img: ProductImage) {
    setDeletingId(img.id);
    setError('');
    const res = await fetch(`/api/admin/products/${productId}/images?imageId=${img.id}`, {
      method: 'DELETE',
    }).then(r => r.json());
    setDeletingId(null);

    if (!res.success) {
      setError(res.error ?? 'Failed to delete image');
      return;
    }
    setImages(prev => prev.filter(i => i.id !== img.id));
    onChanged();
  }

  async function handleDrop(e: React.DragEvent, target: ProductImage) {
    e.preventDefault();
    setDragOverId(null);

    const draggedId = e.dataTransfer.getData('text/plain');
    if (!draggedId || draggedId === target.id) return;

    const from = images.findIndex(i => i.id === draggedId);
    const to = images.findIndex(i => i.id === target.id);
    if (from === -1 || to === -1) return;

    const previous = images;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setImages(next.map((img, i) => ({ ...img, display_order: i })));

    const res = await fetch(`/api/admin/products/${productId}/images`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ order: next.map(i => i.id) }),
    }).then(r => r.json());

    if (!res.success) {
      setImages(previous);
      setError(res.error ?? 'Failed to save order');
      return;
    }
    onChanged();
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-neutral-500">
        Drag to reorder. The first image is the main one shown in the store. JPG, PNG or WebP, max 4 MB each.
      </p>

      {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-4 gap-3">
        {images.map((img, i) => (
          <div
            key={img.id}
            draggable
            onDragStart={e => e.dataTransfer.setData('text/plain', img.id)}
            onDragOver={e => {
              e.preventDefault();
              setDragOverId(img.id);
            }}
            onDragLeave={() => setDragOverId(null)}
            onDrop={e => handleDrop(e, img)}
            className={`relative aspect-3/4 cursor-grab overflow-hidden rounded border bg-neutral-100 ${
              dragOverId === img.id ? 'border-neutral-900 ring-2 ring-neutral-900' : 'border-neutral-200'
            }`}
          >
            <img src={img.image_url} alt="" className="h-full w-full object-cover" draggable={false} />
            {i === 0 && (
              <span className="absolute bottom-0 left-0 right-0 bg-neutral-900/80 py-0.5 text-center text-[10px] font-medium uppercase tracking-wide text-white">
                Main
              </span>
            )}
            <button
              onClick={() => handleDelete(img)}
              disabled={deletingId === img.id}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white hover:bg-red-500 disabled:opacity-60"
              aria-label="Delete image"
            >
              {deletingId === img.id ? '…' : '×'}
            </button>
          </div>
        ))}

        <label
          className={`flex aspect-3/4 cursor-pointer items-center justify-center rounded border-2 border-dashed border-neutral-300 text-center text-xs text-neutral-500 hover:border-neutral-900 ${
            uploading ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {uploading ? 'Uploading...' : '+ Add images'}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={e => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>
    </div>
  );
}
