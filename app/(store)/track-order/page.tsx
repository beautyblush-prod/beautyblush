'use client';

import TrackResult, { type TrackedOrder } from '@/components/store/TrackResult';
import { useState, type FormEvent } from 'react';

const inputClass = 'mt-1 w-full border border-line p-3 text-sm text-plum outline-none focus:border-berry';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function track(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_number: orderNumber, phone }),
      });
      const result = await res.json();
      if (result.success) setOrder(result.data);
      else setError(result.error);
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-center font-display text-3xl text-plum">Track your order</h1>

      <form onSubmit={track} className="mt-6 space-y-4">
        <label className="block text-sm text-muted">
          Order number
          <input required value={orderNumber} onChange={e => setOrderNumber(e.target.value)} className={inputClass} />
        </label>
        <label className="block text-sm text-muted">
          Phone number
          <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-berry py-3 text-sm text-white hover:bg-berry-hover disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-center text-sm text-rose">
          {error}
        </p>
      )}

      {order && <TrackResult key={order.order_number} order={order} phone={phone} />}
    </div>
  );
}
