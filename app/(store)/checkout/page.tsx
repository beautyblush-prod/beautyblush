'use client';

import CheckoutSummary from '@/components/store/CheckoutSummary';
import PaymentMethods, { type PaymentMethod } from '@/components/store/PaymentMethods';
import { useCart } from '@/lib/cart-context';
import { normalizePhone } from '@/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

const FIELDS = [
  { name: 'customer_name', label: 'Full name', required: true, wide: true },
  { name: 'phone', label: 'Phone (03XXXXXXXXX)', required: true, wide: true },
  { name: 'line1', label: 'Address', required: true, wide: true },
  { name: 'city', label: 'City', required: true, wide: false },
  { name: 'postal_code', label: 'Postal code (optional)', required: false, wide: false },
] as const;

const inputClass = 'mt-1 w-full border border-line p-3 text-sm text-plum outline-none focus:border-berry';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalAmount, clearCart, hydrated } = useCart();

  const [form, setForm] = useState({ customer_name: '', phone: '', line1: '', city: '', postal_code: '', notes: '' });
  const [method, setMethod] = useState<PaymentMethod>('cod');
  const [details, setDetails] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/payment-details')
      .then(res => res.json())
      .then(res => res.success && setDetails(res.data))
      .catch(() => {});
  }, []);

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    setError('');

    const phone = normalizePhone(form.phone);
    if (!/^03\d{9}$/.test(phone)) return setError('Enter a valid phone number (03XXXXXXXXX)');

    setPlacing(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: form.customer_name,
          phone,
          shipping_address: { line1: form.line1, city: form.city, postal_code: form.postal_code },
          notes: form.notes,
          payment_method: method,
          items: items.map(i => ({ product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity })),
        }),
      });
      const result = await res.json();

      if (!result.success) {
        setError(result.error);
        setPlacing(false);
        return;
      }

      // The confirmation page reads this
      sessionStorage.setItem('beauty_blush_last_order', JSON.stringify({ ...result.data, phone, payment_method: method }));
      router.push(`/order-confirmation?order=${encodeURIComponent(result.data.order_number)}`);
      clearCart();
    } catch {
      setError('Could not confirm your order. Please contact us before trying again.');
      setPlacing(false);
    }
  }

  if (!hydrated) return <div className="min-h-[60vh]" />;

  // "placing" stays true after success, so the empty state doesn't flash
  if (items.length === 0 && !placing) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="font-display text-2xl text-plum">Your cart is empty</p>
        <Link href="/products" className="bg-berry px-6 py-3 text-sm text-white hover:bg-berry-hover">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 font-display text-3xl text-plum">Checkout</h1>

      <form onSubmit={placeOrder} className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-4 font-display text-xl text-plum">Delivery details</h2>
            <div className="grid grid-cols-2 gap-4">
              {FIELDS.map(f => (
                <label key={f.name} className={`text-sm text-muted ${f.wide ? 'col-span-2' : 'col-span-2 sm:col-span-1'}`}>
                  {f.label}
                  <input
                    type={f.name === 'phone' ? 'tel' : 'text'}
                    required={f.required}
                    value={form[f.name]}
                    onChange={e => setForm(prev => ({ ...prev, [f.name]: e.target.value }))}
                    className={inputClass}
                  />
                </label>
              ))}
              <label className="col-span-2 text-sm text-muted">
                Order notes (optional)
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.notes}
                  onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  className={inputClass}
                />
              </label>
            </div>
          </section>

          <section>
            <h2 className="mb-4 font-display text-xl text-plum">Payment method</h2>
            <PaymentMethods value={method} onChange={setMethod} details={details} />
          </section>
        </div>

        <CheckoutSummary items={items} total={totalAmount} placing={placing} error={error} />
      </form>
    </div>
  );
}
