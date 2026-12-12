import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

// Optional: ?status=payment_review
export async function GET(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const status = request.nextUrl.searchParams.get('status');
  const limit = Number(request.nextUrl.searchParams.get('limit'));

  let query = getSupabaseAdmin().from('orders').select('*, order_items(*)').order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);
  if (limit > 0) query = query.limit(Math.min(limit, 100));

  const { data, error: dbError } = await query;
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}
