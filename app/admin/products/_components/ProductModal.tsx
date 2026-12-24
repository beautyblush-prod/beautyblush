'use client';

import type { Category, Product, ProductImage, ProductOption, ProductVariant } from '@/lib/types';
import { useState } from 'react';
import ProductDetailsForm from './ProductDetailsForm';
import ProductImages from './ProductImages';
import ProductVariants from './ProductVariants';

type Tab = 'details' | 'images' | 'variants';

interface Props {
  product: Product | null; // null = adding a new product
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'details', label: 'Details' },
  { key: 'images', label: 'Images' },
  { key: 'variants', label: 'Variants' },
];

export default function ProductModal({ product, categories, onClose, onSaved }: Props) {
  const [saved, setSaved] = useState<Product | null>(product);
  const [tab, setTab] = useState<Tab>('details');
  const [images, setImages] = useState<ProductImage[]>(() =>
    [...(product?.product_images ?? [])].sort((a, b) => a.display_order - b.display_order),
  );
  const [variants, setVariants] = useState<ProductVariant[]>(() =>
    [...(product?.product_variants ?? [])].sort((a, b) => a.display_order - b.display_order),
  );

  const [options, setOptions] = useState<ProductOption[]>(() => product?.options ?? []);

  // With variants, the product's stock is their total
  const detailsProduct =
    saved && variants.length > 0
      ? { ...saved, stock_quantity: variants.reduce((sum, v) => sum + v.stock_quantity, 0) }
      : saved;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <h3 className="text-base font-semibold text-neutral-900">{saved ? 'Edit Product' : 'Add Product'}</h3>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-900">
            ✕
          </button>
        </div>

        <div className="flex border-b border-neutral-200 px-5">
          {TABS.map(t => {
            const locked = t.key !== 'details' && !saved;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                disabled={locked}
                title={locked ? 'Save the product first' : ''}
                className={`border-b-2 px-4 py-2 text-sm ${
                  tab === t.key
                    ? 'border-neutral-900 font-medium text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                } disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-neutral-500`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto p-5">
          {tab === 'details' && (
            <ProductDetailsForm
              product={detailsProduct}
              hasVariants={variants.length > 0}
              categories={categories}
              onSaved={p => {
                setSaved(p);
                onSaved();
              }}
              onCancel={onClose}
            />
          )}
          {tab === 'images' && saved && (
            <ProductImages productId={saved.id} images={images} setImages={setImages} onChanged={onSaved} />
          )}
          {tab === 'variants' && saved && (
            <ProductVariants
              productId={saved.id}
              options={options}
              setOptions={setOptions}
              variants={variants}
              setVariants={setVariants}
              onChanged={onSaved}
            />
          )}
        </div>
      </div>
    </div>
  );
}
