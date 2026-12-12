'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Stats {
  totalOrders: number;
  paymentReviewOrders: number;
  totalProducts: number;
  totalCategories: number;
  revenue: number;
}

interface RecentOrder {
  id: string;
  order_number: string;
  customer_name: string;
  total: number;
  status: string;
  created_at: string;
}

const STATUS_STYLES: Record<string, string> = {
  awaiting_payment: 'bg-amber-100 text-amber-700',
  payment_review: 'bg-orange-100 text-orange-700',
  confirmed: 'bg-blue-100 text-blue-700',
  processing: 'bg-indigo-100 text-indigo-700',
  shipped: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

const QUICK_LINKS = [
  { label: 'Add product', href: '/admin/products', desc: 'Add a product to the store' },
  { label: 'Manage orders', href: '/admin/orders', desc: 'Review receipts and update status' },
  { label: 'Manage categories', href: '/admin/categories', desc: 'Categories and subcategories' },
  { label: 'Payment settings', href: '/admin/settings', desc: 'Bank details for checkout' },
];

function formatStatus(status: string) {
  return status.replace(/_/g, ' ');
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, ordersRes] = await Promise.all([fetch('/api/admin/stats'), fetch('/api/admin/orders?limit=5')]);
        const [statsJson, ordersJson] = await Promise.all([statsRes.json(), ordersRes.json()]);

        if (!statsJson.success) throw new Error(statsJson.error);
        if (!ordersJson.success) throw new Error(ordersJson.error);

        setStats(statsJson.data);
        setOrders(ordersJson.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const cards = [
    { label: 'Total orders', value: stats?.totalOrders, href: '/admin/orders' },
    {
      label: 'Awaiting review',
      value: stats?.paymentReviewOrders,
      href: '/admin/orders?status=payment_review',
    },
    { label: 'Products', value: stats?.totalProducts, href: '/admin/products' },
    { label: 'Categories', value: stats?.totalCategories, href: '/admin/categories' },
    {
      label: 'Revenue (PKR)',
      value: stats ? stats.revenue.toLocaleString('en-PK') : undefined,
      href: '/admin/orders',
    },
  ];

  return (
    <div className="space-y-6">
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(card => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-lg border border-neutral-200 bg-white p-4 transition-shadow hover:shadow-md"
          >
            <p className="text-2xl font-semibold text-neutral-900">{loading ? '—' : (card.value ?? 0)}</p>
            <p className="mt-1 text-xs text-neutral-500">{card.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-neutral-900">Recent orders</h2>
            <Link href="/admin/orders" className="text-xs text-neutral-500 hover:text-neutral-900">
              View all →
            </Link>
          </div>

          {loading ? (
            <p className="p-6 text-center text-sm text-neutral-500">Loading...</p>
          ) : orders.length === 0 ? (
            <p className="p-6 text-center text-sm text-neutral-500">No orders yet</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {orders.map(order => (
                <li key={order.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {order.order_number} · {order.customer_name}
                    </p>
                    <p className="text-xs text-neutral-500">{new Date(order.created_at).toLocaleDateString('en-PK')}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-medium text-neutral-900">
                      PKR {Number(order.total).toLocaleString('en-PK')}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                        STATUS_STYLES[order.status] ?? 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {formatStatus(order.status)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <div className="border-b border-neutral-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-neutral-900">Quick actions</h2>
          </div>
          <div className="space-y-2 p-4">
            {QUICK_LINKS.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="block rounded border border-neutral-200 px-3 py-2 hover:bg-neutral-50"
              >
                <p className="text-sm font-medium text-neutral-900">{link.label}</p>
                <p className="text-xs text-neutral-500">{link.desc}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
