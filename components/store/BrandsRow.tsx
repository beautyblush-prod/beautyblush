import Link from 'next/link';
import SectionHeader from './SectionHeader';

interface Brand {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
}

export default function BrandsRow({ brands }: { brands: Brand[] }) {
  if (brands.length === 0) return null;

  return (
    <section className="border-t border-line bg-ivory">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <SectionHeader label="Trusted Names" title="Shop by Brand" />

        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {brands.map(brand => (
            <Link
              key={brand.id}
              href={`/products?brand=${brand.slug}`}
              className="group flex h-20 w-36 items-center justify-center border border-line bg-white/50 p-4 transition-colors hover:border-gold sm:h-24 sm:w-44"
            >
              {brand.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={brand.logo_url}
                  alt={brand.name}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain opacity-70 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0"
                />
              ) : (
                <span className="text-center font-display text-lg text-plum">{brand.name}</span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
