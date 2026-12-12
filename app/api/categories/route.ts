import { supabasePublic } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET() {
  const { data, error } = await supabasePublic
    .from('categories')
    .select('id, name, slug, parent_id, image_url, display_order')
    .order('display_order')
    .order('name');

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}
