export interface AdminOrder {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  payment_method: string;
  status: string;
  total: number;
  subtotal: number;
  discount_total: number;
  created_at: string;
  shipping_address: { line1?: string; city?: string; postal_code?: string; notes?: string };
  order_items: {
    id: string;
    product_name: string;
    variant_name: string | null;
    image_url: string | null;
    unit_price: number;
    discount_percent: number;
    quantity: number;
  }[];
  receipt_url?: string | null;
}

export const STATUS_LABELS: Record<string, string> = {
  awaiting_payment: 'Awaiting payment',
  payment_review: 'Payment review',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const PAYMENT_LABELS: Record<string, string> = { cod: 'COD', bank: 'Bank', jazzcash: 'JazzCash' };

export const rs = (n: number) => `Rs ${Number(n).toLocaleString('en-PK')}`;
