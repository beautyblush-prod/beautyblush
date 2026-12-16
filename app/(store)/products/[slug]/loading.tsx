export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 h-4 w-64 animate-pulse bg-blush-pale" />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-4/5 animate-pulse bg-blush-pale" />
        <div className="space-y-4">
          <div className="h-3 w-24 animate-pulse bg-blush-pale" />
          <div className="h-10 w-3/4 animate-pulse bg-blush-pale" />
          <div className="h-8 w-40 animate-pulse bg-blush-pale" />
          <div className="h-24 animate-pulse bg-blush-pale" />
          <div className="h-12 animate-pulse bg-blush-pale" />
        </div>
      </div>
    </div>
  );
}
