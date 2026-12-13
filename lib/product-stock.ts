import { getSupabaseAdmin } from '@/lib/supabase';

// Product stock = total of its variants. Does nothing if the product has no variants.
export async function syncProductStock(supabase: ReturnType<typeof getSupabaseAdmin>, productId: string) {
  const { data } = await supabase.from('product_variants').select('stock_quantity').eq('product_id', productId);
  if (!data || data.length === 0) return;

  const total = data.reduce((sum, v) => sum + v.stock_quantity, 0);
  await supabase
    .from('products')
    .update({ stock_quantity: total, is_in_stock: total > 0 })
    .eq('id', productId);
}
