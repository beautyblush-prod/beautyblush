import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

const MAX_SIZE = 4 * 1024 * 1024;
const FOLDERS = ['categories', 'brands', 'products', 'banners'];
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function POST(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const form = await request.formData();
  const file = form.get('file');
  const folder = String(form.get('folder') ?? 'products');

  if (!(file instanceof File)) {
    return NextResponse.json({ success: false, error: 'No file sent' }, { status: 400 });
  }
  if (!FOLDERS.includes(folder)) {
    return NextResponse.json({ success: false, error: 'Invalid folder' }, { status: 400 });
  }
  if (!TYPES.includes(file.type)) {
    return NextResponse.json({ success: false, error: 'Only JPG, PNG or WebP images are allowed' }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ success: false, error: 'Image must be under 4 MB' }, { status: 400 });
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  const supabase = getSupabaseAdmin();
  const { error: upErr } = await supabase.storage
    .from('product-images')
    .upload(path, file, { contentType: file.type, upsert: false });

  if (upErr) {
    return NextResponse.json({ success: false, error: upErr.message }, { status: 500 });
  }

  const { data } = supabase.storage.from('product-images').getPublicUrl(path);
  return NextResponse.json({ success: true, data: { url: data.publicUrl, path } });
}
