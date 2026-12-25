import { getSupabaseAdmin } from '@/lib/supabase';
import { normalizePhone } from '@/lib/utils';
import { NextRequest, NextResponse } from 'next/server';

const MAX_SIZE = 4 * 1024 * 1024;
const FILE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const orderNumber = String(form.get('order_number') ?? '')
    .trim()
    .toUpperCase();
  const phone = normalizePhone(String(form.get('phone') ?? ''));
  const file = form.get('file');

  if (!orderNumber || !phone) return fail('Order number and phone are required');
  if (!(file instanceof File)) return fail('Choose a receipt file');
  if (!FILE_TYPES[file.type]) return fail('Receipt must be a JPG, PNG, WebP or PDF');
  if (file.size > MAX_SIZE) return fail('Receipt must be under 4 MB');

  const supabase = getSupabaseAdmin();

  const { data: order } = await supabase
    .from('orders')
    .select('id, status, receipt_path')
    .eq('order_number', orderNumber)
    .eq('phone', phone)
    .maybeSingle();

  if (!order) return fail('Order not found. Check your order number and phone number.', 404);
  if (order.status !== 'awaiting_payment' && order.status !== 'payment_review') {
    return fail('A receipt can no longer be uploaded for this order');
  }

  const path = `${order.id}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;

  const { error: upErr } = await supabase.storage
    .from('payment-receipts')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) return fail(upErr.message, 500);

  const { error: dbError } = await supabase
    .from('orders')
    .update({ receipt_path: path, status: 'payment_review' })
    .eq('id', order.id);

  if (dbError) {
    await supabase.storage.from('payment-receipts').remove([path]);
    return fail(dbError.message, 500);
  }

  // Replace the old receipt file if there was one
  if (order.receipt_path) {
    await supabase.storage.from('payment-receipts').remove([order.receipt_path]);
  }

  return NextResponse.json({ success: true });
}
