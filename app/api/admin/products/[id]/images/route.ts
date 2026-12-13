import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  const imageUrl = String(body.image_url ?? '').trim();
  if (!imageUrl) {
    return NextResponse.json({ success: false, error: 'image_url is required' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // Put the new image last unless an order is given
  let displayOrder = Number(body.display_order);
  if (!Number.isFinite(displayOrder)) {
    const { data: last } = await supabase
      .from('product_images')
      .select('display_order')
      .eq('product_id', id)
      .order('display_order', { ascending: false })
      .limit(1)
      .maybeSingle();
    displayOrder = last ? last.display_order + 1 : 0;
  }

  const { data, error: dbError } = await supabase
    .from('product_images')
    .insert({ product_id: id, image_url: imageUrl, display_order: displayOrder })
    .select()
    .single();

  if (dbError) {
    const status = dbError.code === '23503' ? 404 : 500;
    const message = dbError.code === '23503' ? 'Product not found' : dbError.message;
    return NextResponse.json({ success: false, error: message }, { status });
  }
  return NextResponse.json({ success: true, data }, { status: 201 });
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  const order: unknown = body.order;
  if (!Array.isArray(order) || order.length === 0 || order.some(v => typeof v !== 'string')) {
    return NextResponse.json({ success: false, error: 'order must be a list of image ids' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const results = await Promise.all(
    (order as string[]).map((imageId, i) =>
      supabase.from('product_images').update({ display_order: i }).eq('id', imageId).eq('product_id', id),
    ),
  );

  const failed = results.find(r => r.error);
  if (failed?.error) {
    return NextResponse.json({ success: false, error: failed.error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

// DELETE /api/admin/products/:id/images?imageId=...
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const imageId = request.nextUrl.searchParams.get('imageId');
  if (!imageId) {
    return NextResponse.json({ success: false, error: 'imageId is required' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data: image } = await supabase
    .from('product_images')
    .select('image_url')
    .eq('id', imageId)
    .eq('product_id', id)
    .maybeSingle();

  if (!image) {
    return NextResponse.json({ success: false, error: 'Image not found' }, { status: 404 });
  }

  const { error: dbError } = await supabase.from('product_images').delete().eq('id', imageId);
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }

  // Remove the file from Storage too (best effort)
  const marker = '/product-images/';
  const idx = image.image_url.indexOf(marker);
  if (idx !== -1) {
    await supabase.storage.from('product-images').remove([image.image_url.slice(idx + marker.length)]);
  }

  return NextResponse.json({ success: true });
}
