'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import OrderModal from './_components/OrderModal';
import { AdminOrder, PAYMENT_LABELS, STATUS_LABELS, rs } from './_components/types';

function Orders() {
  const params = useSearchParams();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState(params.get('status') ?? '');
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/orders').then(r => r.json());
    if (res.success) {
      setOrders(res.data);
      setError('');
    } else {
      setError(res.error ?? 'Failed to load orders');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = filter ? orders.filter(o => o.status === filter) : orders;
  const tabs = [['', 'All'], ...Object.entries(STATUS_LABELS)];

  return (
    <div>
      <h2 className="mb-4 text-xl font-semibold text-neutral-900">Orders</h2>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`rounded-full border px-3 py-1 text-xs ${
              filter === value ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-200 text-neutral-600'
            }`}
          >
            {label} ({value ? orders.filter(o => o.status === value).length : orders.length})
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {loading ? (
          <p className="p-10 text-center text-sm text-neutral-500">Loading...</p>
        ) : visible.length === 0 ? (
          <p className="p-10 text-center text-sm text-neutral-500">No orders</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                {['Order', 'Date', 'Customer', 'Phone', 'Payment', 'Total', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map(o => (
                <tr
                  key={o.id}
                  onClick={() => setOpenId(o.id)}
                  className="cursor-pointer border-b border-neutral-100 text-neutral-800 hover:bg-neutral-50"
                >
                  <td className="px-4 py-3 font-medium">{o.order_number}</td>
                  <td className="px-4 py-3">
                    {new Date(o.created_at).toLocaleDateString('en-PK', { dateStyle: 'medium' })}
                  </td>
                  <td className="px-4 py-3">{o.customer_name}</td>
                  <td className="px-4 py-3">{o.phone}</td>
                  <td className="px-4 py-3">{PAYMENT_LABELS[o.payment_method]}</td>
                  <td className="px-4 py-3">{rs(o.total)}</td>
                  <td className="px-4 py-3">{STATUS_LABELS[o.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {openId && <OrderModal key={openId} id={openId} onClose={() => setOpenId(null)} onChanged={load} />}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}
