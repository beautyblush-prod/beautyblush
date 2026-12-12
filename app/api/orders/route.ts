import { getSupabaseAdmin } from '@/lib/supabase';
import { finalPrice } from '@/lib/types';
import { NextRequest, NextResponse } from 'next/server';

interface CartItem {
  product_id: string;
  variant_id?: string | null;
  quantity: number;
}

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return fail('Invalid JSON body');
  }

  const customerName = String(body.customer_name ?? '').trim();
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase();
  const phone = String(body.phone ?? '').trim();
  const addr = body.shipping_address ?? {};
  const line1 = String(addr.line1 ?? '').trim();
  const city = String(addr.city ?? '').trim();
  const postalCode = String(addr.postal_code ?? '').trim();
  const country = String(addr.country ?? '').trim();

  if (!customerName) return fail('Name is required');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email');
  if (phone.replace(/\D/g, '').length < 7) return fail('Enter a valid phone number');
  if (!line1 || !city) return fail('Address and city are required');

  const items: CartItem[] = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) return fail('Cart is empty');
  for (const item of items) {
    if (!item.product_id || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) {
      return fail('Invalid cart item');
    }
  }

  const supabase = getSupabaseAdmin();
  const productIds = [...new Set(items.map(i => i.product_id))];

  const { data: products, error: prodError } = await supabase
    .from('products')
    .select('id, name, price, discount_percent, is_in_stock, is_active')
    .in('id', productIds);
  if (prodError) return fail('Failed to load products', 500);

  const productMap = new Map((products ?? []).map(p => [p.id, p]));

  const { data: variants } = await supabase
    .from('product_variants')
    .select('id, product_id, name, is_in_stock')
    .in('product_id', productIds);

  const variantMap = new Map((variants ?? []).map(v => [v.id, v]));
  const productsWithVariants = new Set((variants ?? []).map(v => v.product_id));

  const { data: images } = await supabase
    .from('product_images')
    .select('product_id, image_url, display_order')
    .in('product_id', productIds)
    .order('display_order');

  const imageMap = new Map<string, string>();
  for (const img of images ?? []) {
    if (!imageMap.has(img.product_id)) imageMap.set(img.product_id, img.image_url);
  }

  let subtotal = 0;
  let discountTotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = productMap.get(item.product_id);
    if (!product || !product.is_active) return fail('A product in your cart is no longer available');
    if (!product.is_in_stock) return fail(`"${product.name}" is out of stock`);

    let variantName: string | null = null;
    if (item.variant_id) {
      const variant = variantMap.get(item.variant_id);
      if (!variant || variant.product_id !== product.id) return fail(`Invalid option for "${product.name}"`);
      if (!variant.is_in_stock) return fail(`"${product.name} (${variant.name})" is out of stock`);
      variantName = variant.name;
    } else if (productsWithVariants.has(product.id)) {
      return fail(`Choose an option for "${product.name}"`);
    }

    const unitPrice = Number(product.price);
    const discountPercent = Number(product.discount_percent);
    const lineFull = unitPrice * item.quantity;
    const lineFinal = finalPrice(unitPrice, discountPercent) * item.quantity;

    subtotal += lineFull;
    discountTotal += lineFull - lineFinal;

    orderItems.push({
      product_id: product.id,
      product_name: product.name,
      variant_name: variantName,
      image_url: imageMap.get(product.id) ?? null,
      unit_price: unitPrice,
      discount_percent: discountPercent,
      quantity: item.quantity,
    });
  }

  const total = Math.round((subtotal - discountTotal) * 100) / 100;

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      customer_name: customerName,
      email,
      phone,
      shipping_address: { line1, city, postal_code: postalCode, country },
      subtotal: Math.round(subtotal * 100) / 100,
      discount_total: Math.round(discountTotal * 100) / 100,
      total,
      status: 'awaiting_payment',
    })
    .select('id, order_number, total, status')
    .single();

  if (orderError || !order) return fail('Failed to create order', 500);

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItems.map(i => ({ ...i, order_id: order.id })));

  if (itemsError) {
    await supabase.from('orders').delete().eq('id', order.id);
    return fail('Failed to save order items', 500);
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        order_id: order.id,
        order_number: order.order_number,
        total: order.total,
        status: order.status,
      },
    },
    { status: 201 },
  );
}
