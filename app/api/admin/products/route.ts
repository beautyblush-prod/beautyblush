import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { slugify } from '@/lib/utils';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('products')
    .select(
      '*, brand:brands(id, name), category:categories(id, name, parent_id), product_images(id, image_url, display_order), product_variants(id, name, color_hex, options, is_in_stock, stock_quantity, display_order)',
    )
    .order('created_at', { ascending: false });

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const body = await request.json();
  const name = String(body.name ?? '').trim();
  const price = Number(body.price);
  const discount = Number(body.discount_percent ?? 0);

  if (!name) {
    return NextResponse.json({ success: false, error: 'Name is required' }, { status: 400 });
  }
  if (!Number.isFinite(price) || price < 0) {
    return NextResponse.json({ success: false, error: 'Enter a valid price' }, { status: 400 });
  }
  if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
    return NextResponse.json({ success: false, error: 'Discount must be between 0 and 100' }, { status: 400 });
  }
  const stock = Math.floor(Number(body.stock_quantity ?? 0));
  if (!Number.isFinite(stock) || stock < 0) {
    return NextResponse.json({ success: false, error: 'Stock must be 0 or more' }, { status: 400 });
  }

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('products')
    .insert({
      name,
      slug: slugify(body.slug || name),
      description: body.description || null,
      brand_id: body.brand_id || null,
      category_id: body.category_id || null,
      price,
      discount_percent: discount,
      stock_quantity: stock,
      is_in_stock: stock > 0,
      is_featured: body.is_featured ?? false,
      is_active: body.is_active ?? true,
    })
    .select()
    .single();

  if (dbError) {
    const dup = dbError.code === '23505';
    return NextResponse.json(
      { success: false, error: dup ? 'A product with this slug already exists' : dbError.message },
      { status: dup ? 409 : 500 },
    );
  }
  return NextResponse.json({ success: true, data }, { status: 201 });
}
