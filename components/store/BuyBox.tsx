'use client';

import { useCart } from '@/lib/cart-context';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface Variant {
  id: string;
  name: string;
  color_hex: string | null;
  stock_quantity: number;
  options: Record<string, string>;
}

export interface Option {
  name: string;
  values: { value: string; color_hex: string | null }[];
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
  options: Option[];
  variants: Variant[];
}

const label = 'text-[11px] font-medium uppercase tracking-[0.25em] text-muted';

export default function BuyBox({ product, image, options, variants }: Props) {
  const { addItem } = useCart();
  const router = useRouter();

  const [selected, setSelected] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState(false);

  const hasVariants = variants.length > 0;
  const variant = options.every(o => selected[o.name])
    ? (variants.find(v => options.every(o => v.options[o.name] === selected[o.name])) ?? null)
    : null;
  const available = variant ? variant.stock_quantity : product.stock_quantity;
  const outOfStock = available <= 0;
  const finalPrice = product.price * (1 - product.discount_percent / 100);

  const pickValue = (type: string, value: string) => {
    setSelected(prev => {
      const next = { ...prev };
      if (next[type] === value) delete next[type];
      else next[type] = value;
      return next;
    });
    setQuantity(1);
    setError(false);
  };

  // An option is available if some in-stock combination has it, given the other choices already made
  const isAvailable = (type: string, value: string) =>
    variants.some(
      v =>
        v.stock_quantity > 0 &&
        v.options[type] === value &&
        Object.entries(selected).every(([t, val]) => t === type || v.options[t] === val),
    );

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
        <div className="space-y-5">
          {options.map(opt => (
            <div key={opt.name}>
              <p className={label}>
                {opt.name}
                {selected[opt.name] && (
                  <span className="ml-2 normal-case tracking-normal text-plum">{selected[opt.name]}</span>
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 p-1">
                {opt.values.map(v => {
                  const isSelected = selected[opt.name] === v.value;
                  const soldOut = !isAvailable(opt.name, v.value) && !isSelected;

                  if (v.color_hex) {
                    return (
                      <button
                        key={v.value}
                        onClick={() => pickValue(opt.name, v.value)}
                        disabled={soldOut}
                        title={v.value}
                        aria-label={v.value}
                        aria-pressed={isSelected}
                        style={{ backgroundColor: v.color_hex }}
                        className={`h-9 w-9 rounded-full border border-line transition disabled:cursor-not-allowed disabled:opacity-30 ${
                          isSelected ? 'ring-2 ring-plum ring-offset-2 ring-offset-ivory' : 'hover:scale-105'
                        }`}
                      />
                    );
                  }

                  return (
                    <button
                      key={v.value}
                      onClick={() => pickValue(opt.name, v.value)}
                      disabled={soldOut}
                      aria-pressed={isSelected}
                      className={`border px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${
                        isSelected ? 'border-plum bg-plum text-ivory' : 'border-line text-plum hover:border-plum'
                      }`}
                    >
                      {v.value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {error && <p className="text-sm text-red-700">Please choose all options first.</p>}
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
