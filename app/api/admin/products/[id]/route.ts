import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { slugify } from '@/lib/utils';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  const update: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) {
      return NextResponse.json({ success: false, error: 'Name is required' }, { status: 400 });
    }
    update.name = name;
  }
  if (body.slug !== undefined) update.slug = slugify(body.slug);
  if (body.description !== undefined) update.description = body.description || null;
  if (body.brand_id !== undefined) update.brand_id = body.brand_id || null;
  if (body.category_id !== undefined) update.category_id = body.category_id || null;

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ success: false, error: 'Enter a valid price' }, { status: 400 });
    }
    update.price = price;
  }
  if (body.discount_percent !== undefined) {
    const discount = Number(body.discount_percent);
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      return NextResponse.json({ success: false, error: 'Discount must be between 0 and 100' }, { status: 400 });
    }
    update.discount_percent = discount;
  }

  if (body.stock_quantity !== undefined) {
    const stock = Math.floor(Number(body.stock_quantity));
    if (!Number.isFinite(stock) || stock < 0) {
      return NextResponse.json({ success: false, error: 'Stock must be 0 or more' }, { status: 400 });
    }
    update.stock_quantity = stock;
    update.is_in_stock = stock > 0;
  }
  if (body.is_featured !== undefined) update.is_featured = !!body.is_featured;
  if (body.is_active !== undefined) update.is_active = !!body.is_active;

  const { data, error: dbError } = await getSupabaseAdmin().from('products').update(update).eq('id', id).select().single();

  if (dbError) {
    const dup = dbError.code === '23505';
    return NextResponse.json(
      { success: false, error: dup ? 'A product with this slug already exists' : dbError.message },
      { status: dup ? 409 : 500 },
    );
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const supabase = getSupabaseAdmin();

  // Grab the image URLs first, the rows disappear with the product
  const { data: images } = await supabase.from('product_images').select('image_url').eq('product_id', id);

  const { error: dbError } = await supabase.from('products').delete().eq('id', id);
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }

  // Remove the files from Storage too (best effort)
  const marker = '/product-images/';
  const paths = (images ?? [])
    .map(img => {
      const idx = img.image_url.indexOf(marker);
      return idx === -1 ? null : img.image_url.slice(idx + marker.length);
    })
    .filter((p): p is string => p !== null);
  if (paths.length > 0) {
    await supabase.storage.from('product-images').remove(paths);
  }

  return NextResponse.json({ success: true });
}
