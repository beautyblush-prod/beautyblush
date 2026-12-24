export interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  display_order: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  display_order: number;
}

export interface ProductOptionValue {
  value: string;
  color_hex: string | null;
}

export interface ProductOption {
  name: string;
  values: ProductOptionValue[];
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  color_hex: string | null;
  options: Record<string, string>;
  is_in_stock: boolean;
  stock_quantity: number;
  display_order: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  brand_id: string | null;
  category_id: string | null;
  price: number;
  discount_percent: number;
  is_in_stock: boolean;
  stock_quantity: number;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  options: ProductOption[];
  brand?: Brand | null;
  category?: Category | null;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

export type OrderStatus =
  | 'awaiting_payment'
  | 'payment_review'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  variant_name: string | null;
  image_url: string | null;
  unit_price: number;
  discount_percent: number;
  quantity: number;
}

export interface Banner {
  id: string;
  image_url: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface PromoBanner {
  id: string;
  image_url: string;
  link_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  email: string;
  phone: string;
  shipping_address: Record<string, string>;
  subtotal: number;
  discount_total: number;
  total: number;
  status: OrderStatus;
  receipt_path: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

export function finalPrice(price: number, discountPercent: number) {
  return Math.round(price * (1 - discountPercent / 100) * 100) / 100;
}
