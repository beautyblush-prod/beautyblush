import Link from 'next/link';

export interface CardProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  discount_percent: number;
  is_in_stock: boolean;
  brands: { name: string } | null;
  product_images: { image_url: string; display_order: number }[];
}

const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;

export default function ProductCard({ product }: { product: CardProduct }) {
  const image = [...product.product_images].sort((a, b) => a.display_order - b.display_order)[0]?.image_url;
  const hasDiscount = product.discount_percent > 0;
  const finalPrice = product.price * (1 - product.discount_percent / 100);

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-4/5 overflow-hidden bg-blush-pale">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-4xl text-plum/40">
            {product.name.charAt(0)}
          </div>
        )}

        {hasDiscount && (
          <span className="absolute left-3 top-3 rounded-full bg-plum px-2.5 py-1 text-[11px] font-medium text-ivory">
            -{Math.round(product.discount_percent)}%
          </span>
        )}

        {!product.is_in_stock && (
          <span className="absolute inset-x-0 bottom-0 bg-ivory/90 py-2 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
            Out of stock
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1 text-center">
        {product.brands && <p className="text-[11px] uppercase tracking-[0.2em] text-muted">{product.brands.name}</p>}
        <h3 className="line-clamp-2 text-sm text-plum">{product.name}</h3>
        <p className="text-sm">
          <span className="font-medium text-plum">{pkr(finalPrice)}</span>
          {hasDiscount && <span className="ml-2 text-muted line-through">{pkr(product.price)}</span>}
        </p>
      </div>
    </Link>
  );
}
