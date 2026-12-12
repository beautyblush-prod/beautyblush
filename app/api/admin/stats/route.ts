import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const db = getSupabaseAdmin();

  const [orders, review, products, categories, paid] = await Promise.all([
    db.from('orders').select('*', { count: 'exact', head: true }),
    db.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'payment_review'),
    db.from('products').select('*', { count: 'exact', head: true }),
    db.from('categories').select('*', { count: 'exact', head: true }),
    db.from('orders').select('total').in('status', ['confirmed', 'processing', 'shipped', 'delivered']),
  ]);

  const failed = [orders, review, products, categories, paid].find(r => r.error);
  if (failed?.error) {
    return NextResponse.json({ success: false, error: failed.error.message }, { status: 500 });
  }

  const revenue = (paid.data ?? []).reduce((sum, o) => sum + Number(o.total), 0);

  return NextResponse.json({
    success: true,
    data: {
      totalOrders: orders.count ?? 0,
      paymentReviewOrders: review.count ?? 0,
      totalProducts: products.count ?? 0,
      totalCategories: categories.count ?? 0,
      revenue,
    },
  });
}
