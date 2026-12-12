import { requireAdmin } from '@/lib/admin-auth';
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
  if (body.is_in_stock !== undefined) update.is_in_stock = !!body.is_in_stock;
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
  return NextResponse.json({ success: true });
}
