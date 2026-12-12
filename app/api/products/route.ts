import { supabasePublic } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

const SELECT =
  '*, brand:brands(id, name, slug), category:categories(id, name, slug, parent_id), product_images(id, image_url, display_order), product_variants(id, name, color_hex, is_in_stock, display_order)';

// Query params: category (slug), brand (slug), q, featured=1, sort, limit, offset
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const categorySlug = p.get('category');
  const brandSlug = p.get('brand');
  const q = p.get('q')?.trim();
  const featured = p.get('featured') === '1';
  const sort = p.get('sort') ?? 'newest';
  const limit = Math.min(Math.max(Number(p.get('limit')) || 24, 1), 100);
  const offset = Math.max(Number(p.get('offset')) || 0, 0);

  let categoryIds: string[] | null = null;
  if (categorySlug) {
    const { data: cat } = await supabasePublic.from('categories').select('id').eq('slug', categorySlug).maybeSingle();
    if (!cat) {
      return NextResponse.json({ success: false, error: 'Category not found' }, { status: 404 });
    }
    // A parent category also shows its subcategories' products
    const { data: children } = await supabasePublic.from('categories').select('id').eq('parent_id', cat.id);
    categoryIds = [cat.id, ...(children ?? []).map(c => c.id)];
  }

  let brandId: string | null = null;
  if (brandSlug) {
    const { data: brand } = await supabasePublic.from('brands').select('id').eq('slug', brandSlug).maybeSingle();
    if (!brand) {
      return NextResponse.json({ success: false, error: 'Brand not found' }, { status: 404 });
    }
    brandId = brand.id;
  }

  let query = supabasePublic
    .from('products')
    .select(SELECT, { count: 'exact' })
    .order('display_order', { referencedTable: 'product_images' })
    .order('display_order', { referencedTable: 'product_variants' });

  if (categoryIds) query = query.in('category_id', categoryIds);
  if (brandId) query = query.eq('brand_id', brandId);
  if (featured) query = query.eq('is_featured', true);
  if (q) query = query.ilike('name', `%${q}%`);

  if (sort === 'price_asc') query = query.order('price', { ascending: true });
  else if (sort === 'price_desc') query = query.order('price', { ascending: false });
  else query = query.order('created_at', { ascending: false });

  const { data, error, count } = await query.range(offset, offset + limit - 1);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, data, total: count ?? 0 });
}
