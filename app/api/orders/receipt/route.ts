import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

const MAX_SIZE = 4 * 1024 * 1024;

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const orderNumber = String(form.get('order_number') ?? '')
    .trim()
    .toUpperCase();
  const email = String(form.get('email') ?? '')
    .trim()
    .toLowerCase();
  const file = form.get('file');

  if (!orderNumber || !email) return fail('Order number and email are required');
  if (!(file instanceof File)) return fail('Choose a receipt file');
  if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
    return fail('Receipt must be an image or a PDF');
  }
  if (file.size > MAX_SIZE) return fail('Receipt must be under 4 MB');

  const supabase = getSupabaseAdmin();

  const { data: order } = await supabase
    .from('orders')
    .select('id, status, receipt_path')
    .eq('order_number', orderNumber)
    .eq('email', email)
    .maybeSingle();

  if (!order) return fail('Order not found. Check your order number and email.', 404);
  if (order.status !== 'awaiting_payment' && order.status !== 'payment_review') {
    return fail('A receipt can no longer be uploaded for this order');
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${order.id}/${crypto.randomUUID()}.${ext}`;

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
