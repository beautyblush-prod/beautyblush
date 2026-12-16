'use client';

import { useState } from 'react';

interface Props {
  images: { id: string; image_url: string }[];
  name: string;
  discountPercent: number;
}

export default function ProductGallery({ images, name, discountPercent }: Props) {
  const [current, setCurrent] = useState(0);
  const main = images[current]?.image_url;

  return (
    <div>
      <div className="relative aspect-4/5 overflow-hidden bg-blush-pale">
        {main ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={main} alt={name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-6xl text-plum/40">
            {name.charAt(0)}
          </div>
        )}

        {discountPercent > 0 && (
          <span className="absolute left-4 top-4 rounded-full bg-plum px-3 py-1 text-xs font-medium text-ivory">
            -{Math.round(discountPercent)}%
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setCurrent(i)}
              aria-label={`Show image ${i + 1}`}
              className={`aspect-4/5 w-16 overflow-hidden border bg-blush-pale transition-colors sm:w-20 ${
                i === current ? 'border-plum' : 'border-line hover:border-plum/50'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.image_url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
