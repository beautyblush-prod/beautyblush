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
  if (body.parent_id !== undefined) {
    if (body.parent_id === id) {
      return NextResponse.json({ success: false, error: 'A category cannot be its own parent' }, { status: 400 });
    }
    update.parent_id = body.parent_id || null;
  }
  if (body.image_url !== undefined) update.image_url = body.image_url || null;
  if (body.display_order !== undefined) update.display_order = Number(body.display_order) || 0;
  if (body.is_active !== undefined) update.is_active = !!body.is_active;

  const { data, error: dbError } = await getSupabaseAdmin().from('categories').update(update).eq('id', id).select().single();

  if (dbError) {
    const status = dbError.code === '23505' ? 409 : 500;
    const message = dbError.code === '23505' ? 'A category with this slug already exists' : dbError.message;
    return NextResponse.json({ success: false, error: message }, { status });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const supabase = getSupabaseAdmin();
  const { count } = await supabase.from('categories').select('id', { count: 'exact', head: true }).eq('parent_id', id);

  if (count && count > 0) {
    return NextResponse.json({ success: false, error: 'Delete or move its subcategories first' }, { status: 409 });
  }

  const { error: dbError } = await supabase.from('categories').delete().eq('id', id);
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
