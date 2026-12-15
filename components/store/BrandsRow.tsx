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

        {/* Desktop */}
        <div className="hidden flex-wrap items-center justify-center gap-6 sm:flex">
          {brands.map(brand => (
            <BrandCard key={brand.id} brand={brand} className="h-22.5 w-37.5" />
          ))}
        </div>

        {/* Mobile: swipeable, 3 rows */}
        <div className="overflow-x-auto pb-2 scrollbar-none sm:hidden [&::-webkit-scrollbar]:hidden">
          <div className="grid w-max auto-cols-22.5 grid-flow-col grid-rows-[repeat(3,90px)] gap-1">
            {brands.map(brand => (
              <BrandCard key={brand.id} brand={brand} className="h-full w-full" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function BrandCard({ brand, className }: { brand: Brand; className: string }) {
  return (
    <Link
      href={`/products?brand=${brand.slug}`}
      className={`flex items-center justify-center rounded-lg p-2 text-center transition-shadow duration-200 hover:shadow-md ${className}`}
    >
      {brand.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logo_url} alt={brand.name} loading="lazy" className="max-h-full max-w-full object-contain" />
      ) : (
        <span className="font-display text-lg text-plum">{brand.name}</span>
      )}
    </Link>
  );
}
