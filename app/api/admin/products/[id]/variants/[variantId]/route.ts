import { requireAdmin } from '@/lib/admin-auth';
import { syncProductStock } from '@/lib/product-stock';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string; variantId: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id, variantId } = await params;

  const body = await request.json();
  const update: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) {
      return NextResponse.json({ success: false, error: 'Variant name is required' }, { status: 400 });
    }
    update.name = name;
  }
  if (body.color_hex !== undefined) {
    const colorHex = body.color_hex ? String(body.color_hex).trim() : null;
    if (colorHex && !/^#[0-9a-fA-F]{6}$/.test(colorHex)) {
      return NextResponse.json({ success: false, error: 'Color must be like #FF5A8A' }, { status: 400 });
    }
    update.color_hex = colorHex;
  }
  if (body.stock_quantity !== undefined) {
    const stock = Math.floor(Number(body.stock_quantity));
    if (!Number.isFinite(stock) || stock < 0) {
      return NextResponse.json({ success: false, error: 'Stock must be 0 or more' }, { status: 400 });
    }
    update.stock_quantity = stock;
    update.is_in_stock = stock > 0;
  }
  if (body.display_order !== undefined) update.display_order = Number(body.display_order) || 0;

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('product_variants')
    .update(update)
    .eq('id', variantId)
    .eq('product_id', id)
    .select()
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ success: false, error: 'Variant not found' }, { status: 404 });
  }
  if (update.stock_quantity !== undefined) await syncProductStock(getSupabaseAdmin(), id);
  return NextResponse.json({ success: true, data });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id, variantId } = await params;

  const { error: dbError } = await getSupabaseAdmin()
    .from('product_variants')
    .delete()
    .eq('id', variantId)
    .eq('product_id', id);

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }

  await syncProductStock(getSupabaseAdmin(), id);
  return NextResponse.json({ success: true });
}
