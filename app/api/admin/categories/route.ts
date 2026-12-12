import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { slugify } from '@/lib/utils';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('categories')
    .select('*')
    .order('display_order')
    .order('name');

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
  if (!name) {
    return NextResponse.json({ success: false, error: 'Name is required' }, { status: 400 });
  }

  const { data, error: dbError } = await getSupabaseAdmin()
    .from('categories')
    .insert({
      name,
      slug: slugify(body.slug || name),
      parent_id: body.parent_id || null,
      image_url: body.image_url || null,
      display_order: Number(body.display_order) || 0,
      is_active: body.is_active ?? true,
    })
    .select()
    .single();

  if (dbError) {
    const status = dbError.code === '23505' ? 409 : 500;
    const message = dbError.code === '23505' ? 'A category with this slug already exists' : dbError.message;
    return NextResponse.json({ success: false, error: message }, { status });
  }
  return NextResponse.json({ success: true, data }, { status: 201 });
}
