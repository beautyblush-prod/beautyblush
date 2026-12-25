import { getSupabaseAdmin } from '@/lib/supabase';
import { finalPrice } from '@/lib/types';
import { NextRequest, NextResponse } from 'next/server';

interface CartItem {
  product_id: string;
  variant_id?: string | null;
  quantity: number;
}

const PAYMENT_METHODS = ['cod', 'bank', 'jazzcash'];

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

const round = (n: number) => Math.round(n * 100) / 100;

// +923001234567, 00923001234567 and 0300 1234567 all become 03001234567
const normalizePhone = (value: string) => value.replace(/\D/g, '').replace(/^(0092|92)(?=3)/, '0');

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return fail('Invalid JSON body');
  }

  const customerName = String(body?.customer_name ?? '').trim();
  const phone = normalizePhone(String(body?.phone ?? ''));
  const paymentMethod = String(body?.payment_method ?? '');
  const addr = body?.shipping_address ?? {};
  const line1 = String(addr.line1 ?? '').trim();
  const city = String(addr.city ?? '').trim();
  const postalCode = String(addr.postal_code ?? '').trim();
  const notes = String(body?.notes ?? '')
    .trim()
    .slice(0, 500);

  if (!customerName) return fail('Name is required');
  if (!/^03\d{9}$/.test(phone)) return fail('Enter a valid phone number (03XXXXXXXXX)');
  if (!line1 || !city) return fail('Address and city are required');
  if (!PAYMENT_METHODS.includes(paymentMethod)) return fail('Choose a payment method');

  const items: CartItem[] = Array.isArray(body?.items) ? body.items : [];
  if (items.length === 0) return fail('Cart is empty');
  for (const item of items) {
    if (!item?.product_id || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) {
      return fail('Invalid cart item');
    }
  }

  const supabase = getSupabaseAdmin();
  const productIds = [...new Set(items.map(i => i.product_id))];

  const [productsRes, variantsRes, imagesRes] = await Promise.all([
    supabase.from('products').select('id, name, price, discount_percent, is_active').in('id', productIds),
    supabase.from('product_variants').select('id, product_id, name').in('product_id', productIds),
    supabase.from('product_images').select('product_id, image_url').in('product_id', productIds).order('display_order'),
  ]);
  if (productsRes.error || variantsRes.error) return fail('Failed to load products', 500);

  const variants = variantsRes.data ?? [];
  const productMap = new Map((productsRes.data ?? []).map(p => [p.id, p]));
  const variantMap = new Map(variants.map(v => [v.id, v]));
  const productsWithVariants = new Set(variants.map(v => v.product_id));

  const imageMap = new Map<string, string>();
  for (const img of imagesRes.data ?? []) {
    if (!imageMap.has(img.product_id)) imageMap.set(img.product_id, img.image_url);
  }

  let subtotal = 0;
  let discountTotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = productMap.get(item.product_id);
    if (!product || !product.is_active) return fail('A product in your cart is no longer available');

    const variant = item.variant_id ? variantMap.get(item.variant_id) : null;
    if (item.variant_id && (!variant || variant.product_id !== product.id)) {
      return fail(`Invalid option for "${product.name}"`);
    }
    if (!variant && productsWithVariants.has(product.id)) {
      return fail(`Choose an option for "${product.name}"`);
    }

    const unitPrice = Number(product.price);
    const discountPercent = Number(product.discount_percent);
    const lineFull = unitPrice * item.quantity;

    subtotal += lineFull;
    discountTotal += lineFull - finalPrice(unitPrice, discountPercent) * item.quantity;

    orderItems.push({
      product_id: product.id,
      variant_id: variant?.id ?? null,
      product_name: product.name,
      variant_name: variant?.name ?? null,
      image_url: imageMap.get(product.id) ?? null,
      unit_price: unitPrice,
      discount_percent: discountPercent,
      quantity: item.quantity,
    });
  }

  const { data: order, error: orderError } = await supabase.rpc('place_order', {
    p_order: {
      customer_name: customerName,
      phone,
      shipping_address: { line1, city, postal_code: postalCode, country: 'Pakistan', notes },
      subtotal: round(subtotal),
      discount_total: round(discountTotal),
      total: round(subtotal - discountTotal),
      payment_method: paymentMethod,
    },
    p_items: orderItems,
  });

  if (orderError) {
    // P0001 is the "not enough stock" message from place_order
    return orderError.code === 'P0001' ? fail(orderError.message) : fail('Failed to create order', 500);
  }

  return NextResponse.json({ success: true, data: order }, { status: 201 });
}
