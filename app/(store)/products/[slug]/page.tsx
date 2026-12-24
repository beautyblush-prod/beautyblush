import BuyBox, { type Option, type Variant } from '@/components/store/BuyBox';
import ProductGallery from '@/components/store/ProductGallery';
import { supabasePublic } from '@/lib/supabase';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const revalidate = 60;

interface ProductData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  discount_percent: number;
  stock_quantity: number;
  options: Option[];
  brands: { name: string; slug: string } | null;
  categories: { name: string; slug: string } | null;
  product_images: { id: string; image_url: string; display_order: number }[];
  product_variants: (Variant & { display_order: number })[];
}

const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const { data } = await supabasePublic
    .from('products')
    .select(
      'id, name, slug, description, price, discount_percent, stock_quantity, options, brands(name, slug), categories(name, slug), product_images(id, image_url, display_order), product_variants(id, name, color_hex, options, stock_quantity, display_order)',
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .order('display_order', { referencedTable: 'product_images' })
    .order('display_order', { referencedTable: 'product_variants' })
    .maybeSingle();

  if (!data) notFound();
  const product = data as unknown as ProductData;

  const hasDiscount = product.discount_percent > 0;
  const finalPrice = product.price * (1 - product.discount_percent / 100);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link href="/" className="hover:text-plum">
          Home
        </Link>
        <span>›</span>
        <Link href="/products" className="hover:text-plum">
          Products
        </Link>
        {product.categories && (
          <>
            <span>›</span>
            <Link href={`/products?category=${product.categories.slug}`} className="hover:text-plum">
              {product.categories.name}
            </Link>
          </>
        )}
        <span>›</span>
        <span className="max-w-48 truncate text-plum">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={product.product_images} name={product.name} discountPercent={product.discount_percent} />

        <div>
          {product.brands && (
            <Link
              href={`/products?brand=${product.brands.slug}`}
              className="text-[11px] font-medium uppercase tracking-[0.25em] text-gold hover:text-plum"
            >
              {product.brands.name}
            </Link>
          )}

          <h1 className="mt-2 font-display text-3xl leading-tight text-plum sm:text-4xl">{product.name}</h1>

          <p className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl text-plum">{pkr(finalPrice)}</span>
            {hasDiscount && (
              <>
                <span className="text-muted line-through">{pkr(product.price)}</span>
                <span className="rounded-full bg-blush-pale px-2.5 py-1 text-xs font-medium text-plum">
                  Save {pkr(product.price - finalPrice)}
                </span>
              </>
            )}
          </p>

          <div className="my-6 h-px w-12 bg-gold" />

          {product.description && (
            <p className="mb-8 whitespace-pre-line text-sm leading-relaxed text-muted">{product.description}</p>
          )}

          <BuyBox
            product={{
              id: product.id,
              name: product.name,
              slug: product.slug,
              price: product.price,
              discount_percent: product.discount_percent,
              stock_quantity: product.stock_quantity,
            }}
            image={product.product_images[0]?.image_url ?? null}
            options={product.options}
            variants={product.product_variants}
          />

          <dl className="mt-8 space-y-2 border-t border-line pt-6 text-sm">
            {product.categories && (
              <div className="flex gap-3">
                <dt className="w-24 text-muted">Category</dt>
                <dd className="text-plum">{product.categories.name}</dd>
              </div>
            )}
            {product.brands && (
              <div className="flex gap-3">
                <dt className="w-24 text-muted">Brand</dt>
                <dd className="text-plum">{product.brands.name}</dd>
              </div>
            )}
            <div className="flex gap-3">
              <dt className="w-24 text-muted">Payment</dt>
              <dd className="text-plum">Bank Transfer</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
