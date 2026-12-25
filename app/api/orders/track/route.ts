import { getSupabaseAdmin } from '@/lib/supabase';
import { finalPrice } from '@/lib/types';
import { normalizePhone } from '@/lib/utils';
import { NextRequest, NextResponse } from 'next/server';

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return fail('Invalid JSON body');
  }

  const orderNumber = String(body?.order_number ?? '')
    .trim()
    .toUpperCase();
  const phone = normalizePhone(String(body?.phone ?? ''));
  if (!orderNumber || !phone) return fail('Order number and phone are required');

  const { data, error } = await getSupabaseAdmin()
    .from('orders')
    .select(
      'order_number, status, payment_method, total, created_at, order_items(product_name, variant_name, quantity, unit_price, discount_percent)',
    )
    .eq('order_number', orderNumber)
    .eq('phone', phone)
    .maybeSingle();

  if (error) return fail('Could not load the order', 500);
  if (!data) return fail('Order not found. Check your order number and phone number.', 404);

  const { order_items, ...order } = data;
  const items = order_items.map(i => ({
    name: i.product_name,
    variant: i.variant_name,
    quantity: i.quantity,
    line_total: finalPrice(Number(i.unit_price), Number(i.discount_percent)) * i.quantity,
  }));

  return NextResponse.json({ success: true, data: { ...order, items } });
}
