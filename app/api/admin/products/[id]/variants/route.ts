import { requireAdmin } from '@/lib/admin-auth';
import { syncProductStock } from '@/lib/product-stock';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  const name = String(body.name ?? '').trim();
  if (!name) {
    return NextResponse.json({ success: false, error: 'Variant name is required' }, { status: 400 });
  }

  const colorHex = body.color_hex ? String(body.color_hex).trim() : null;
  if (colorHex && !/^#[0-9a-fA-F]{6}$/.test(colorHex)) {
    return NextResponse.json({ success: false, error: 'Color must be like #FF5A8A' }, { status: 400 });
  }

  const stock = Math.floor(Number(body.stock_quantity ?? 0));
  if (!Number.isFinite(stock) || stock < 0) {
    return NextResponse.json({ success: false, error: 'Stock must be 0 or more' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  let displayOrder = Number(body.display_order);
  if (!Number.isFinite(displayOrder)) {
    const { data: last } = await supabase
      .from('product_variants')
      .select('display_order')
      .eq('product_id', id)
      .order('display_order', { ascending: false })
      .limit(1)
      .maybeSingle();
    displayOrder = last ? last.display_order + 1 : 0;
  }

  const { data, error: dbError } = await supabase
    .from('product_variants')
    .insert({
      product_id: id,
      name,
      color_hex: colorHex,
      stock_quantity: stock,
      is_in_stock: stock > 0,
      display_order: displayOrder,
    })
    .select()
    .single();

  if (dbError) {
    const status = dbError.code === '23503' ? 404 : 500;
    const message = dbError.code === '23503' ? 'Product not found' : dbError.message;
    return NextResponse.json({ success: false, error: message }, { status });
  }
  await syncProductStock(supabase, id);
  return NextResponse.json({ success: true, data }, { status: 201 });
}
