import BannerSlider from '@/components/store/BannerSlider';
import { supabasePublic } from '@/lib/supabase';

export const revalidate = 60;

export default async function HomePage() {
  const { data: banners } = await supabasePublic
    .from('banners')
    .select('id, image_url')
    .eq('is_active', true)
    .order('display_order');

  return (
    <>
      <BannerSlider banners={banners ?? []} />
    </>
  );
}
