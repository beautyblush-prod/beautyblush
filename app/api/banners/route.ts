import { supabasePublic } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET() {
  const { data, error } = await supabasePublic
    .from('banners')
    .select('id, image_url, display_order')
    .eq('is_active', true)
    .order('display_order')
    .order('created_at');

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}
