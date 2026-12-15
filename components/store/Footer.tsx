import Link from 'next/link';

interface Props {
  categories: { id: string; name: string; slug: string }[];
}

const heading = 'text-[11px] font-medium uppercase tracking-[0.25em] text-gold';
const link = 'text-sm text-ivory/80 transition-colors hover:text-ivory';

export default function Footer({ categories }: Props) {
  return (
    <footer className="bg-plum text-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h3 className="font-display text-3xl">Beauty Blush</h3>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/70">Authentic cosmetics from brands you trust.</p>
        </div>

        <div>
          <p className={heading}>Categories</p>
          <ul className="mt-4 space-y-2.5">
            {categories.map(cat => (
              <li key={cat.id}>
                <Link href={`/category/${cat.slug}`} className={link}>
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className={heading}>Customer Service</p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link href="/track-order" className={link}>
                Track Order
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className={heading}>Contact</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/80">
            <li>+92 300 0000000</li>
            <li>hello@beautyblush.com</li>
            <li>Karachi, Pakistan</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/15">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-ivory/60 sm:px-6">
          © {new Date().getFullYear()} Beauty Blush. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
