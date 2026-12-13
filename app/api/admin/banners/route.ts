import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('banners')
    .select('*')
    .order('display_order')
    .order('created_at');

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const body = await request.json();
  const imageUrl = String(body.image_url ?? '').trim();
  if (!imageUrl) {
    return NextResponse.json({ success: false, error: 'image_url is required' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // New banner goes last
  const { data: last } = await supabase
    .from('banners')
    .select('display_order')
    .order('display_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error: dbError } = await supabase
    .from('banners')
    .insert({
      image_url: imageUrl,
      display_order: last ? last.display_order + 1 : 0,
      is_active: body.is_active ?? true,
    })
    .select()
    .single();

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data }, { status: 201 });
}
