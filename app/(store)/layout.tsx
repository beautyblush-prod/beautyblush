import Footer from '@/components/store/Footer';
import Navbar from '@/components/store/Navbar';
import { CartProvider } from '@/lib/cart-context';
import { supabasePublic } from '@/lib/supabase';

export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const { data } = await supabasePublic
    .from('categories')
    .select('id, name, slug, parent_id, image_url')
    .eq('is_active', true)
    .order('display_order')
    .order('name');

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <Navbar categories={data ?? []} />
        <main className="flex-1">{children}</main>
        <Footer categories={(data ?? []).filter(c => !c.parent_id)} />
      </div>
    </CartProvider>
  );
}
