import Link from 'next/link';

function pageList(current: number, total: number): (number | '…')[] {
  const nums = [...new Set([1, total, current - 1, current, current + 1])]
    .filter(p => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  nums.forEach((p, i) => {
    if (i > 0 && p - nums[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

interface Props {
  page: number;
  totalPages: number;
  params: Record<string, string>;
}

export default function Pagination({ page, totalPages, params }: Props) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const q = new URLSearchParams(params);
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return s ? `/products?${s}` : '/products';
  };

  const base = 'flex h-10 min-w-10 items-center justify-center border px-3 text-sm transition-colors';
  const idle = `${base} border-line text-plum hover:border-plum`;
  const disabled = `${base} border-line text-muted/50`;

  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={href(page - 1)} className={idle}>
          Previous
        </Link>
      ) : (
        <span className={disabled}>Previous</span>
      )}

      {pageList(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-current={p === page ? 'page' : undefined}
            className={p === page ? `${base} border-plum bg-plum text-ivory` : idle}
          >
            {p}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={href(page + 1)} className={idle}>
          Next
        </Link>
      ) : (
        <span className={disabled}>Next</span>
      )}
    </nav>
  );
}
