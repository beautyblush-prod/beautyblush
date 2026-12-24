/* eslint-disable @next/next/no-img-element */
'use client';

import SectionHeader from '@/components/store/SectionHeader';
import { useCart } from '@/lib/cart-context';
import Link from 'next/link';

const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;

const primaryBtn =
  'border border-berry bg-berry text-xs font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-berry-hover';

export default function CartPage() {
  const { items, itemCount, totalAmount, hydrated, removeItem, updateQty, clearCart } = useCart();

  // Wait for the saved cart to load, so the empty message doesn't flash
  if (!hydrated) return <div className="min-h-[60vh]" />;

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-7xl flex-col items-center justify-center px-4 py-16 text-center">
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-gold"
        >
          <path d="M5 8h14l-1 12H6L5 8z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
        <h1 className="mt-6 font-display text-3xl text-plum">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted">Looks like you haven&apos;t added anything yet.</p>
        <Link href="/products" className={`mt-8 inline-block px-8 py-3 ${primaryBtn}`}>
          Start Shopping
        </Link>
      </div>
    );
  }

  const savings = items.reduce((sum, i) => sum + (i.original_price - i.unit_price) * i.quantity, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <SectionHeader label={`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`} title="Shopping Cart" />

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start lg:gap-12">
        <div>
          <div className="mb-3 flex items-center justify-between text-xs">
            <Link href="/products" className="text-muted transition-colors hover:text-plum">
              ← Continue shopping
            </Link>
            <button onClick={clearCart} className="text-muted underline transition-colors hover:text-rose">
              Clear all
            </button>
          </div>

          <ul className="divide-y divide-line border-y border-line">
            {items.map(item => (
              <li key={`${item.product_id}-${item.variant_id ?? 'default'}`} className="flex gap-4 py-5 sm:gap-6">
                <Link
                  href={`/products/${item.slug}`}
                  className="block aspect-4/5 w-20 shrink-0 overflow-hidden bg-blush-pale sm:w-28"
                >
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-display text-3xl text-plum/40">
                      {item.name.charAt(0)}
                    </div>
                  )}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.slug}`}
                        className="block truncate text-sm text-plum transition-colors hover:text-plum-hover sm:text-base"
                      >
                        {item.name}
                      </Link>
                      {item.variant_name && <p className="mt-0.5 text-xs text-muted">{item.variant_name}</p>}
                      <p className="mt-1 text-sm">
                        <span className={item.discount_percent > 0 ? 'text-rose' : 'text-plum'}>{pkr(item.unit_price)}</span>
                        {item.discount_percent > 0 && (
                          <span className="ml-2 text-xs text-muted line-through">{pkr(item.original_price)}</span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => removeItem(item.product_id, item.variant_id)}
                      className="shrink-0 text-xs text-muted underline transition-colors hover:text-rose"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-4">
                    <div className="inline-flex items-center border border-line">
                      <button
                        onClick={() => updateQty(item.product_id, item.variant_id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="h-9 w-9 text-lg text-plum transition-colors hover:bg-blush-pale disabled:text-muted/40 disabled:hover:bg-transparent"
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-sm text-plum">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product_id, item.variant_id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="h-9 w-9 text-lg text-plum transition-colors hover:bg-blush-pale"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-plum">{pkr(item.unit_price * item.quantity)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="border border-line bg-cream p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl text-plum">Order Summary</h2>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="text-plum">{pkr(totalAmount)}</span>
            </div>
            {savings > 0 && (
              <div className="flex justify-between">
                <span className="text-muted">You save</span>
                <span className="text-rose">{pkr(savings)}</span>
              </div>
            )}
          </div>

          <div className="my-5 h-px bg-line" />

          <div className="flex items-baseline justify-between">
            <span className="font-display text-xl text-plum">Total</span>
            <span className="font-display text-2xl text-plum">{pkr(totalAmount)}</span>
          </div>

          <Link href="/checkout" className={`mt-6 block w-full py-3.5 text-center ${primaryBtn}`}>
            Proceed to Checkout
          </Link>

          <p className="mt-4 text-center text-xs text-muted">Pay by bank transfer and upload your receipt at checkout.</p>
        </aside>
      </div>
    </div>
  );
}
