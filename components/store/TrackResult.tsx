import ReceiptUpload from '@/components/store/ReceiptUpload';

export interface TrackedOrder {
  order_number: string;
  status: string;
  payment_method: 'cod' | 'bank' | 'jazzcash';
  total: number;
  created_at: string;
  items: { name: string; variant: string | null; quantity: number; line_total: number }[];
}

const STATUS: Record<string, string> = {
  awaiting_payment: 'Waiting for payment',
  payment_review: 'Checking your payment',
  confirmed: 'Confirmed',
  processing: 'Being prepared',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;

export default function TrackResult({ order, phone }: { order: TrackedOrder; phone: string }) {
  const canUpload = order.payment_method !== 'cod' && ['awaiting_payment', 'payment_review'].includes(order.status);

  return (
    <div className="mt-8">
      <div className="border border-line p-4 text-sm">
        <div className="flex justify-between gap-4">
          <div>
            <p className="font-medium text-plum">{order.order_number}</p>
            <p className="text-muted">{new Date(order.created_at).toLocaleDateString('en-PK', { dateStyle: 'medium' })}</p>
          </div>
          <p className="h-fit bg-blush-pale px-3 py-1 text-plum">{STATUS[order.status] ?? order.status}</p>
        </div>

        <ul className="mt-4 space-y-2 border-t border-line pt-4">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-4 text-plum">
              <span>
                {item.name}
                {item.variant ? ` (${item.variant})` : ''} × {item.quantity}
              </span>
              <span className="shrink-0">{rs(item.line_total)}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 flex justify-between border-t border-line pt-4 font-medium text-plum">
          <span>Total</span>
          <span>{rs(Number(order.total))}</span>
        </p>
      </div>

      {canUpload && order.status === 'payment_review' && (
        <p className="mt-4 text-sm text-muted">We already have your receipt. Upload again only to replace it.</p>
      )}

      {canUpload && (
        <ReceiptUpload
          orderNumber={order.order_number}
          phone={phone}
          method={order.payment_method as 'bank' | 'jazzcash'}
          total={Number(order.total)}
        />
      )}
    </div>
  );
}
