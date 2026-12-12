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

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('orders')
    .update({ status: body.status })
    .eq('id', id)
    .select('id, order_number, status')
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data });
}
