import type { useCart } from '@/lib/cart-context';

interface Props {
  items: ReturnType<typeof useCart>['items'];
  total: number;
  placing: boolean;
  error: string;
}

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;

export default function CheckoutSummary({ items, total, placing, error }: Props) {
  const saved = items.reduce((sum, i) => sum + (i.original_price - i.unit_price) * i.quantity, 0);

  return (
    <aside className="border border-line p-5 lg:sticky lg:top-24">
      <h2 className="mb-4 font-display text-xl text-plum">Order summary</h2>

      <ul className="space-y-3">
        {items.map(i => (
          <li key={`${i.product_id}-${i.variant_id ?? ''}`} className="flex gap-3 text-sm">
            <div className="h-16 w-13 shrink-0 bg-blush-pale">
              {i.image_url && <img src={i.image_url} alt={i.name} className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-plum">{i.name}</p>
              <p className="text-muted">
                {i.variant_name ? `${i.variant_name} · ` : ''}Qty {i.quantity}
              </p>
            </div>
            <p className="text-plum">{rs(i.unit_price * i.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
        <p className="flex justify-between text-muted">
          <span>Subtotal</span>
          <span>{rs(total + saved)}</span>
        </p>
        {saved > 0 && (
          <p className="flex justify-between text-rose">
            <span>You save</span>
            <span>-{rs(saved)}</span>
          </p>
        )}
        <p className="flex justify-between text-base font-medium text-plum">
          <span>Total</span>
          <span>{rs(total)}</span>
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-rose">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={placing}
        className="mt-4 w-full bg-berry py-3 text-sm text-white hover:bg-berry-hover disabled:opacity-60"
      >
        {placing ? 'Placing order...' : 'Place order'}
      </button>
    </aside>
  );
}
