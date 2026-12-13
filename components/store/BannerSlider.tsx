'use client';

import { useCallback, useEffect, useState } from 'react';

interface Banner {
  id: string;
  image_url: string;
}

const INTERVAL = 5000;

export default function BannerSlider({ banners }: { banners: Banner[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  const next = useCallback(() => setCurrent(c => (c + 1) % count), [count]);
  const prev = () => setCurrent(c => (c - 1 + count) % count);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(next, INTERVAL);
    return () => clearInterval(timer);
  }, [count, paused, next]);

  if (count === 0) {
    return (
      <section className="flex h-65 items-center justify-center bg-blush-pale sm:h-[60vh] sm:max-h-150">
        <p className="font-display text-3xl text-plum sm:text-5xl">Beauty Blush</p>
      </section>
    );
  }

  const arrow =
    'absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/80 text-plum backdrop-blur-sm transition-colors hover:bg-ivory sm:flex';

  return (
    <section
      className="relative h-65 w-full overflow-hidden bg-blush-pale sm:h-[60vh] sm:max-h-150"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {banners.map((banner, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={banner.id}
          src={banner.image_url}
          alt=""
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            i === current ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-blush/25 via-transparent to-plum/20" />
      {count > 1 && (
        <>
          <button onClick={prev} aria-label="Previous banner" className={`${arrow} left-4`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button onClick={next} aria-label="Next banner" className={`${arrow} right-4`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((banner, i) => (
              <button
                key={banner.id}
                onClick={() => setCurrent(i)}
                aria-label={`Go to banner ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === current ? 'w-6 bg-ivory' : 'w-1.5 bg-ivory/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
