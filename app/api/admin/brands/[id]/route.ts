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
  if (body.logo_url !== undefined) update.logo_url = body.logo_url || null;
  if (body.display_order !== undefined) update.display_order = Number(body.display_order) || 0;
  if (body.is_active !== undefined) update.is_active = !!body.is_active;

  const { data, error: dbError } = await getSupabaseAdmin().from('brands').update(update).eq('id', id).select().single();

  if (dbError) {
    const status = dbError.code === '23505' ? 409 : 500;
    const message = dbError.code === '23505' ? 'A brand with this slug already exists' : dbError.message;
    return NextResponse.json({ success: false, error: message }, { status });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const { error: dbError } = await getSupabaseAdmin().from('brands').delete().eq('id', id);
  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
