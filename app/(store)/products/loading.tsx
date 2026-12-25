export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto mb-10 h-16 w-56 animate-pulse bg-blush-pale" />
      <div className="mb-8 h-11 animate-pulse bg-blush-pale" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-4/5 animate-pulse bg-blush-pale" />
            <div className="mx-auto mt-3 h-4 w-3/4 animate-pulse bg-blush-pale" />
          </div>
        ))}
      </div>
    </div>
  );
}
