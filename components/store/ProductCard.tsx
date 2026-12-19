'use client';

import { useCart } from '@/lib/cart-context';
import Link from 'next/link';
import { useState } from 'react';

export interface CardProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  discount_percent: number;
  is_in_stock: boolean;
  categories: { name: string } | null;
  product_variants: { id: string }[];
  product_images: { image_url: string; display_order: number }[];
}

const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;

const btn = 'block w-full border py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.15em] transition-colors';

export default function ProductCard({ product }: { product: CardProduct }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const image = [...product.product_images].sort((a, b) => a.display_order - b.display_order)[0]?.image_url ?? null;
  const hasDiscount = product.discount_percent > 0;
  const finalPrice = product.price * (1 - product.discount_percent / 100);
  const hasVariants = product.product_variants.length > 0;
  const href = `/products/${product.slug}`;

  const handleAdd = () => {
    addItem({
      product_id: product.id,
      variant_id: null,
      name: product.name,
      slug: product.slug,
      image_url: image,
      variant_name: null,
      unit_price: finalPrice,
      original_price: product.price,
      discount_percent: product.discount_percent,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="group border border-line p-3">
      <Link href={href} className="relative block aspect-4/5 overflow-hidden bg-blush-pale">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-4xl text-plum/40">
            {product.name.charAt(0)}
          </div>
        )}

        {hasDiscount && (
          <span className="absolute left-3 top-3 rounded-full bg-rose px-2.5 py-1 text-[11px] font-medium text-ivory">
            -{Math.round(product.discount_percent)}%
          </span>
        )}
      </Link>

      <div className="mt-3">
        {!product.is_in_stock ? (
          <span className={`${btn} cursor-not-allowed border-line text-muted`}>Out of stock</span>
        ) : hasVariants ? (
          <Link href={href} className={`${btn} border-berry text-berry hover:bg-berry hover:text-ivory`}>
            Select options
          </Link>
        ) : (
          <button onClick={handleAdd} className={`${btn} border-berry bg-berry text-ivory hover:bg-berry-hover`}>
            {added ? '✓ Added' : 'Add to cart'}
          </button>
        )}
      </div>

      <Link href={href} className="mt-3 block space-y-1 text-center">
        {product.categories && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">{product.categories.name}</p>
        )}
        <h3 title={product.name} className="line-clamp-1 text-sm text-plum">
          {product.name}
        </h3>
        <p className="text-sm">
          <span className={`font-semibold ${hasDiscount ? 'text-rose' : 'text-plum'}`}>{pkr(finalPrice)}</span>
          {hasDiscount && <span className="ml-2 text-xs text-muted line-through">{pkr(product.price)}</span>}
        </p>
      </Link>
    </div>
  );
}
