import BannerSlider from '@/components/store/BannerSlider';
import CategoriesRow from '@/components/store/CategoriesRow';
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

  return (
    <>
      <BannerSlider banners={banners ?? []} />
      <CategoriesRow categories={categories ?? []} />
    </>
  );
}
