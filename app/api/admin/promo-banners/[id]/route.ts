import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  const update: Record<string, unknown> = {};

  if (body.display_order !== undefined) update.display_order = Number(body.display_order) || 0;
  if (body.is_active !== undefined) update.is_active = !!body.is_active;
  if (body.link_url !== undefined) update.link_url = String(body.link_url ?? '').trim() || null;

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('promo_banners')
    .update(update)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ success: false, error: 'Promo banner not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const supabase = getSupabaseAdmin();
  const { data: promo } = await supabase.from('promo_banners').select('image_url').eq('id', id).maybeSingle();
  if (!promo) {
    return NextResponse.json({ success: false, error: 'Promo banner not found' }, { status: 404 });
  }

  const { error: dbError } = await supabase.from('promo_banners').delete().eq('id', id);
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }

  // Remove the file from Storage too (best effort)
  const marker = '/product-images/';
  const idx = promo.image_url.indexOf(marker);
  if (idx !== -1) {
    await supabase.storage.from('product-images').remove([promo.image_url.slice(idx + marker.length)]);
  }

  return NextResponse.json({ success: true });
}
