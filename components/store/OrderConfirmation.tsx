'use client';

import ReceiptUpload from '@/components/store/ReceiptUpload';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';

const subscribe = () => () => {};

export default function OrderConfirmation({ orderNumber }: { orderNumber: string }) {
  const [copied, setCopied] = useState(false);
  const stored = useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem('beauty_blush_last_order'),
    () => null,
  );

  const parsed = stored ? JSON.parse(stored) : null;
  const order = parsed?.order_number === orderNumber ? parsed : null;

  async function copy() {
    await navigator.clipboard.writeText(orderNumber);
    setCopied(true);
  }

  if (!orderNumber) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Link href="/products" className="bg-berry px-6 py-3 text-sm text-white hover:bg-berry-hover">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush-pale">
        <Check className="h-7 w-7 text-rose" />
      </div>
      <h1 className="mt-4 font-display text-3xl text-plum">Thank you</h1>

      <p className="mt-3 text-sm text-muted">Your order number</p>
      <div className="mt-1 flex items-center justify-center gap-3">
        <span className="text-lg font-medium text-plum">{orderNumber}</span>
        <button type="button" onClick={copy} className="border border-line px-3 py-1 text-xs text-plum">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="mt-2 text-sm text-muted">Save it. You'll need it with your phone number to track this order.</p>

      {order?.payment_method === 'cod' && (
        <p className="mt-6 border border-line p-4 text-sm text-plum">Your order is confirmed. Pay when it arrives.</p>
      )}

      {order && order.payment_method !== 'cod' && (
        <ReceiptUpload
          orderNumber={orderNumber}
          phone={order.phone}
          method={order.payment_method}
          total={Number(order.total)}
        />
      )}

      {!order && (
        <Link href="/track-order" className="mt-6 block text-sm text-berry underline">
          Track your order
        </Link>
      )}

      <Link href="/products" className="mt-8 inline-block bg-berry px-6 py-3 text-sm text-white hover:bg-berry-hover">
        Continue shopping
      </Link>
    </div>
  );
}
