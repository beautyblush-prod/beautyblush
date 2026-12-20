import BannerSlider from '@/components/store/BannerSlider';
import BrandsRow from '@/components/store/BrandsRow';
import CategoriesRow from '@/components/store/CategoriesRow';
import CategoryProductRow from '@/components/store/CategoryProductRow';
import FeaturedProducts from '@/components/store/FeaturedProducts';
import FeaturesStrip from '@/components/store/FeaturesStrip';
import NewArrivals from '@/components/store/NewArrivals';
import OnSaleProducts from '@/components/store/OnSaleProducts';
import PromoBanners from '@/components/store/PromoBanners';
import type { CardProduct } from '@/components/store/ProductCard';
import { supabasePublic } from '@/lib/supabase';

export const revalidate = 60;

export default async function HomePage() {
  const { data: banners } = await supabasePublic
    .from('banners')
    .select('id, image_url')
    .eq('is_active', true)
    .order('display_order');

  const { data: categories } = await supabasePublic
    .from('categories')
    .select('id, name, slug, image_url')
    .eq('is_active', true)
    .is('parent_id', null)
    .order('display_order')
    .order('name');

  const { data: featured } = await supabasePublic
    .from('products')
    .select(
      'id, name, slug, price, discount_percent, is_in_stock, categories(name), product_variants(id), product_images(image_url, display_order)',
    )
    .eq('is_active', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(8);

  const { data: onSale } = await supabasePublic
    .from('products')
    .select(
      'id, name, slug, price, discount_percent, is_in_stock, categories(name), product_variants(id), product_images(image_url, display_order)',
    )
    .eq('is_active', true)
    .gt('discount_percent', 0)
    .order('discount_percent', { ascending: false })
    .limit(8);

  const { data: newest } = await supabasePublic
    .from('products')
    .select(
      'id, name, slug, price, discount_percent, is_in_stock, categories(name), product_variants(id), product_images(image_url, display_order)',
    )
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(8);

  const { data: promos } = await supabasePublic
    .from('promo_banners')
    .select('id, image_url, link_url')
    .eq('is_active', true)
    .order('display_order');

  const { data: brands } = await supabasePublic
    .from('brands')
    .select('id, name, slug, logo_url')
    .eq('is_active', true)
    .order('display_order')
    .order('name');

  const { data: allCats } = await supabasePublic.from('categories').select('id, parent_id').eq('is_active', true);

  const rowCandidates = await Promise.all(
    (categories ?? []).slice(0, 4).map(async cat => {
      const ids = [cat.id, ...(allCats ?? []).filter(c => c.parent_id === cat.id).map(c => c.id)];
      const { data } = await supabasePublic
        .from('products')
        .select(
          'id, name, slug, price, discount_percent, is_in_stock, categories(name), product_variants(id), product_images(image_url, display_order)',
        )
        .eq('is_active', true)
        .in('category_id', ids)
        .order('created_at', { ascending: false })
        .limit(4);
      return { category: cat, products: (data ?? []) as unknown as CardProduct[] };
    }),
  );
  const categoryRows = rowCandidates.filter(r => r.products.length > 0).slice(0, 2);

  return (
    <>
      <BannerSlider banners={banners ?? []} />
      <FeaturesStrip />
      <CategoriesRow categories={categories ?? []} />
      <OnSaleProducts products={(onSale ?? []) as unknown as CardProduct[]} />
      <NewArrivals products={(newest ?? []) as unknown as CardProduct[]} />
      <PromoBanners promos={promos ?? []} />
      <BrandsRow brands={brands ?? []} />
      {categoryRows.map((row, i) => (
        <CategoryProductRow key={row.category.id} category={row.category} products={row.products} tinted={i === 1} />
      ))}
      <FeaturedProducts products={(featured ?? []) as unknown as CardProduct[]} />
    </>
  );
}
