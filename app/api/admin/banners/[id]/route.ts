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

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('banners')
    .update(update)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ success: false, error: 'Banner not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const supabase = getSupabaseAdmin();
  const { data: banner } = await supabase.from('banners').select('image_url').eq('id', id).maybeSingle();
  if (!banner) {
    return NextResponse.json({ success: false, error: 'Banner not found' }, { status: 404 });
  }

  const { error: dbError } = await supabase.from('banners').delete().eq('id', id);
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }

  // Remove the file from Storage too (best effort)
  const marker = '/product-images/';
  const idx = banner.image_url.indexOf(marker);
  if (idx !== -1) {
    await supabase.storage.from('product-images').remove([banner.image_url.slice(idx + marker.length)]);
  }

  return NextResponse.json({ success: true });
}
