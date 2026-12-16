import Pagination from '@/components/store/Pagination';
import ProductCard, { type CardProduct } from '@/components/store/ProductCard';
import ProductsToolbar from '@/components/store/ProductsToolbar';
import SectionHeader from '@/components/store/SectionHeader';
import { supabasePublic } from '@/lib/supabase';
import Link from 'next/link';

const PER_PAGE = 80;

const SELECT =
  'id, name, slug, price, discount_percent, is_in_stock, categories(name), product_variants(id), product_images(image_url, display_order)';

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

const toNum = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const q = first(sp.q).trim();
  const category = first(sp.category);
  const brand = first(sp.brand);
  const sort = first(sp.sort) || 'newest';
  const min = toNum(first(sp.min));
  const max = toNum(first(sp.max));
  const page = Math.max(1, parseInt(first(sp.page)) || 1);

  const [{ data: categoriesData }, { data: brandsData }] = await Promise.all([
    supabasePublic
      .from('categories')
      .select('id, name, slug, parent_id')
      .eq('is_active', true)
      .order('display_order')
      .order('name'),
    supabasePublic.from('brands').select('id, name, slug').eq('is_active', true).order('display_order').order('name'),
  ]);
  const categories = categoriesData ?? [];
  const brands = brandsData ?? [];

  // A parent category also includes its subcategories' products
  let categoryIds: string[] | null = null;
  const activeCategory = categories.find(c => c.slug === category);
  if (category) {
    categoryIds = activeCategory
      ? [activeCategory.id, ...categories.filter(c => c.parent_id === activeCategory.id).map(c => c.id)]
      : [];
  }

  let brandId: string | null = null;
  if (brand) brandId = brands.find(b => b.slug === brand)?.id ?? null;

  const noMatch = (category && !activeCategory) || (brand && !brandId);

  let products: CardProduct[] = [];
  let total = 0;

  if (!noMatch) {
    let query = supabasePublic.from('products').select(SELECT, { count: 'exact' }).eq('is_active', true);

    if (categoryIds) query = query.in('category_id', categoryIds);
    if (brandId) query = query.eq('brand_id', brandId);
    if (q) query = query.ilike('name', `%${q}%`);
    if (min !== null) query = query.gte('price', min);
    if (max !== null) query = query.lte('price', max);

    if (sort === 'price_asc') query = query.order('price', { ascending: true });
    else if (sort === 'price_desc') query = query.order('price', { ascending: false });
    else if (sort === 'name_asc') query = query.order('name', { ascending: true });
    else query = query.order('created_at', { ascending: false });
    query = query.order('id'); // keeps page order stable when values tie

    const from = (page - 1) * PER_PAGE;
    const { data, count } = await query.range(from, from + PER_PAGE - 1);
    products = (data ?? []) as unknown as CardProduct[];
    total = count ?? 0;
  }

  const totalPages = Math.ceil(total / PER_PAGE);

  // Current filters without the page number, used by the pagination links
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const s = first(v);
    if (s && k !== 'page') params[k] = s;
  }

  const title = q ? `Results for “${q}”` : (activeCategory?.name ?? 'All Products');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <SectionHeader label="Shop" title={title} />

      <ProductsToolbar categories={categories} brands={brands} total={total} />

      {products.length === 0 ? (
        <div className="py-20 text-center">
          <h3 className="font-display text-3xl text-plum">No products found</h3>
          <p className="mt-2 text-sm text-muted">Try a different search or remove some filters.</p>
          <Link
            href="/products"
            className="mt-6 inline-block border border-plum px-8 py-3 text-xs font-medium uppercase tracking-[0.2em] text-plum transition-colors hover:bg-plum hover:text-ivory"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {products.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} params={params} />
        </>
      )}
    </div>
  );
}
