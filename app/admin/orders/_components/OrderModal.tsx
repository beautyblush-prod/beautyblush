/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useState } from 'react';
import { AdminOrder, PAYMENT_LABELS, STATUS_LABELS, rs } from './types';

interface Props {
  id: string;
  onClose: () => void;
  onChanged: () => void;
}

export default function OrderModal({ id, onClose, onChanged }: Props) {
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/admin/orders/${id}`)
      .then(r => r.json())
      .then(res => (res.success ? setOrder(res.data) : setError(res.error)))
      .catch(() => setError('Failed to load order'));
  }, [id]);

  async function changeStatus(status: string) {
    if (!order) return;
    if (status === 'cancelled' && !confirm('Cancel this order? Stock will be put back. This cannot be undone.')) return;

    setSaving(true);
    setError('');
    const res = await fetch(`/api/admin/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).then(r => r.json());

    if (res.success) {
      setOrder({ ...order, status });
      onChanged();
    } else {
      setError(res.error ?? 'Failed to update status');
    }
    setSaving(false);
  }

  const address = order?.shipping_address;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <h3 className="text-base font-semibold text-neutral-900">{order?.order_number ?? 'Order'}</h3>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-900">
            ✕
          </button>
        </div>

        <div className="space-y-5 p-5 text-sm text-neutral-800">
          {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-600">{error}</p>}

          {!order ? (
            !error && <p className="text-neutral-500">Loading...</p>
          ) : (
            <>
              <div>
                <p className="font-medium">{order.customer_name}</p>
                <p>{order.phone}</p>
                <p>{[address?.line1, address?.city, address?.postal_code].filter(Boolean).join(', ')}</p>
                {address?.notes && <p className="mt-2 text-neutral-500">Notes: {address.notes}</p>}
              </div>

              <ul className="space-y-3 border-t border-neutral-200 pt-4">
                {order.order_items.map(i => (
                  <li key={i.id} className="flex items-center gap-3">
                    <div className="h-14 w-11 shrink-0 bg-neutral-100">
                      {i.image_url && <img src={i.image_url} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="flex-1">
                      <p>{i.product_name}</p>
                      <p className="text-neutral-500">
                        {i.variant_name ? `${i.variant_name} · ` : ''}Qty {i.quantity}
                        {Number(i.discount_percent) > 0 ? ` · ${i.discount_percent}% off` : ''}
                      </p>
                    </div>
                    <p>{rs((Math.round(i.unit_price * (100 - i.discount_percent)) / 100) * i.quantity)}</p>
                  </li>
                ))}
              </ul>

              <div className="flex justify-between border-t border-neutral-200 pt-4 font-semibold">
                <span>Total ({PAYMENT_LABELS[order.payment_method]})</span>
                <span>{rs(order.total)}</span>
              </div>

              {order.payment_method !== 'cod' &&
                (order.receipt_url ? (
                  <a href={order.receipt_url} target="_blank" rel="noreferrer" className="inline-block underline">
                    View receipt
                  </a>
                ) : (
                  <p className="text-neutral-500">No receipt uploaded yet</p>
                ))}

              <label className="flex items-center gap-3">
                Status
                <select
                  value={order.status}
                  disabled={saving || order.status === 'cancelled'}
                  onChange={e => changeStatus(e.target.value)}
                  className="rounded border border-neutral-300 px-3 py-2"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
