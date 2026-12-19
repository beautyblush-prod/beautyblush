import Link from 'next/link';
import SectionHeader from './SectionHeader';

interface Category {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
}

export default function CategoriesRow({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="bg-cream">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <SectionHeader label="Browse" title="Shop by Category" />

        <div className="flex gap-6 overflow-x-auto px-2 py-2 scrollbar-none sm:justify-center sm:gap-10 [&::-webkit-scrollbar]:hidden">
          {categories.map(cat => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="group flex w-24 shrink-0 flex-col items-center gap-3"
            >
              <div className="h-24 w-24 overflow-hidden rounded-full bg-blush-pale ring-2 ring-blush ring-offset-2 ring-offset-cream transition-transform duration-300 group-hover:scale-105">
                {cat.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cat.image_url} alt={cat.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-display text-3xl text-plum">
                    {cat.name.charAt(0)}
                  </div>
                )}
              </div>
              <span className="text-center text-sm text-plum transition-colors group-hover:text-plum-hover">{cat.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
