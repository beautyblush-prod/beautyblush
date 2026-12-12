import { supabasePublic } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  const { slug } = await params;

  const { data, error } = await supabasePublic
    .from('products')
    .select(
      '*, brand:brands(id, name, slug, logo_url), category:categories(id, name, slug, parent_id), product_images(id, image_url, display_order), product_variants(id, name, color_hex, is_in_stock, display_order)',
    )
    .eq('slug', slug)
    .order('display_order', { referencedTable: 'product_images' })
    .order('display_order', { referencedTable: 'product_variants' })
    .maybeSingle();

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data });
}
