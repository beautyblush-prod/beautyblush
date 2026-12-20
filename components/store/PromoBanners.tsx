/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';

interface Promo {
  id: string;
  image_url: string;
  link_url: string | null;
}

export default function PromoBanners({ promos }: { promos: Promo[] }) {
  if (promos.length === 0) return null;
  const single = promos.length === 1;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden">
        {promos.map(promo => {
          const cls = `block aspect-2/1 shrink-0 snap-start overflow-hidden bg-blush-pale ${
            single ? 'w-full' : 'w-[85%] sm:w-[calc(50%-0.5rem)]'
          }`;
          const img = (
            <img
              src={promo.image_url}
              alt="Promotion"
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          );

          if (!promo.link_url) {
            return (
              <div key={promo.id} className={cls}>
                {img}
              </div>
            );
          }
          if (promo.link_url.startsWith('/')) {
            return (
              <Link key={promo.id} href={promo.link_url} className={cls}>
                {img}
              </Link>
            );
          }
          return (
            <a key={promo.id} href={promo.link_url} target="_blank" rel="noopener noreferrer" className={cls}>
              {img}
            </a>
          );
        })}
      </div>
    </section>
  );
}
