'use client';

import { useCart } from '@/lib/cart-context';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface Variant {
  id: string;
  name: string;
  color_hex: string | null;
  stock_quantity: number;
}

interface Props {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    discount_percent: number;
    stock_quantity: number;
  };
  image: string | null;
  variants: Variant[];
}

const label = 'text-[11px] font-medium uppercase tracking-[0.25em] text-muted';

export default function BuyBox({ product, image, variants }: Props) {
  const { addItem } = useCart();
  const router = useRouter();

  const [variantId, setVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState(false);

  const hasVariants = variants.length > 0;
  const variant = variants.find(v => v.id === variantId) ?? null;
  const available = variant ? variant.stock_quantity : product.stock_quantity;
  const outOfStock = available <= 0;
  const finalPrice = product.price * (1 - product.discount_percent / 100);

  const pickVariant = (id: string) => {
    setVariantId(id === variantId ? null : id);
    setQuantity(1);
    setError(false);
  };

  const submit = () => {
    if (hasVariants && !variant) {
      setError(true);
      return false;
    }
    addItem({
      product_id: product.id,
      variant_id: variant?.id ?? null,
      name: product.name,
      slug: product.slug,
      image_url: image,
      variant_name: variant?.name ?? null,
      unit_price: finalPrice,
      original_price: product.price,
      discount_percent: product.discount_percent,
      quantity,
    });
    return true;
  };

  const handleAdd = () => {
    if (!submit()) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleBuyNow = () => {
    if (submit()) router.push('/cart');
  };

  const stockText = outOfStock ? 'Out of stock' : available <= 5 ? `Only ${available} left` : 'In stock';
  const stockDot = outOfStock ? 'bg-muted' : available <= 5 ? 'bg-gold' : 'bg-emerald-600';

  return (
    <div className="space-y-6">
      {hasVariants && (
        <div>
          <p className={label}>
            Option
            {variant && <span className="ml-2 normal-case tracking-normal text-plum">{variant.name}</span>}
          </p>
          <div className="mt-3 flex flex-wrap gap-3 p-1">
            {variants.map(v => {
              const selected = v.id === variantId;
              const soldOut = v.stock_quantity <= 0;

              if (v.color_hex) {
                return (
                  <button
                    key={v.id}
                    onClick={() => pickVariant(v.id)}
                    disabled={soldOut}
                    title={v.name}
                    aria-label={v.name}
                    aria-pressed={selected}
                    style={{ backgroundColor: v.color_hex }}
                    className={`h-9 w-9 rounded-full border border-line transition disabled:cursor-not-allowed disabled:opacity-30 ${
                      selected ? 'ring-2 ring-plum ring-offset-2 ring-offset-ivory' : 'hover:scale-105'
                    }`}
                  />
                );
              }

              return (
                <button
                  key={v.id}
                  onClick={() => pickVariant(v.id)}
                  disabled={soldOut}
                  aria-pressed={selected}
                  className={`border px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${
                    selected ? 'border-plum bg-plum text-ivory' : 'border-line text-plum hover:border-plum'
                  }`}
                >
                  {v.name}
                </button>
              );
            })}
          </div>
          {error && <p className="mt-2 text-sm text-red-700">Please choose an option first.</p>}
        </div>
      )}

      <div className="flex items-center gap-2 text-sm text-plum">
        <span className={`h-2 w-2 rounded-full ${stockDot}`} />
        {stockText}
      </div>

      {outOfStock ? (
        <button
          disabled
          className="w-full cursor-not-allowed border border-line py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-muted"
        >
          Out of stock
        </button>
      ) : (
        <>
          <div>
            <p className={label}>Quantity</p>
            <div className="mt-3 inline-flex items-center border border-line">
              <button
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="h-11 w-11 text-lg text-plum transition-colors hover:bg-blush-pale disabled:text-muted/40 disabled:hover:bg-transparent"
              >
                −
              </button>
              <span className="w-12 text-center text-sm text-plum">{quantity}</span>
              <button
                onClick={() => setQuantity(q => Math.min(available, q + 1))}
                disabled={quantity >= available}
                aria-label="Increase quantity"
                className="h-11 w-11 text-lg text-plum transition-colors hover:bg-blush-pale disabled:text-muted/40 disabled:hover:bg-transparent"
              >
                +
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleAdd}
              className="w-full border border-plum bg-plum py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-plum-hover"
            >
              {added ? '✓ Added to cart' : 'Add to cart'}
            </button>
            <button
              onClick={handleBuyNow}
              className="w-full border border-plum py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-plum transition-colors hover:bg-plum hover:text-ivory"
            >
              Buy now
            </button>
          </div>
        </>
      )}
    </div>
  );
}
