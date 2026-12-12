import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const supabase = getSupabaseAdmin();
  const { data: order, error: dbError } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', id)
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  if (!order) {
    return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  }

  let receiptUrl: string | null = null;
  if (order.receipt_path) {
    const { data: signed } = await supabase.storage.from('payment-receipts').createSignedUrl(order.receipt_path, 3600);
    receiptUrl = signed?.signedUrl ?? null;
  }

  return NextResponse.json({ success: true, data: { ...order, receipt_url: receiptUrl } });
}
