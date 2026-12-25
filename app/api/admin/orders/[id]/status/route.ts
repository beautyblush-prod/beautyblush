import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

const STATUSES = ['awaiting_payment', 'payment_review', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  if (!STATUSES.includes(body.status)) {
    return NextResponse.json({ success: false, error: 'Invalid status' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  const { error: updateError } =
    body.status === 'cancelled'
      ? await supabase.rpc('cancel_order', { p_order_id: id })
      : await supabase.from('orders').update({ status: body.status }).eq('id', id).neq('status', 'cancelled');

  if (updateError) {
    return NextResponse.json({ success: false, error: updateError.message }, { status: 500 });
  }

  const { data, error: dbError } = await supabase
    .from('orders')
    .select('id, order_number, status')
    .eq('id', id)
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  }
  if (data.status !== body.status) {
    return NextResponse.json({ success: false, error: 'A cancelled order cannot be reopened' }, { status: 400 });
  }
  return NextResponse.json({ success: true, data });
}
