import Link from 'next/link';
import ProductCard, { type CardProduct } from './ProductCard';
import SectionHeader from './SectionHeader';

export default function FeaturedProducts({ products }: { products: CardProduct[] }) {
  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeader label="Handpicked" title="Featured Products" />

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {products.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/products"
          className="inline-block border border-plum px-8 py-3 text-xs font-medium uppercase tracking-[0.2em] text-plum transition-colors hover:bg-plum hover:text-ivory"
        >
          View All Products
        </Link>
      </div>
    </section>
  );
}
