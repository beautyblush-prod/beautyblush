const features = [
  {
    title: '100% Authentic',
    text: 'Original products from trusted brands',
    icon: <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2 2 4-4" />,
  },
  {
    title: 'Secure Bank Transfer',
    text: 'Pay by bank transfer and upload your receipt',
    icon: <path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />,
  },
  {
    title: 'Order Tracking',
    text: 'Follow your order from payment to delivery',
    icon: <path d="M3 7l9-4 9 4v10l-9 4-9-4V7zM3 7l9 4m0 0l9-4m-9 4v10" />,
  },
];

export default function FeaturesStrip() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-line px-2 sm:px-6">
        {features.map(f => (
          <div
            key={f.title}
            className="flex flex-col items-center justify-center gap-1 px-2 py-4 text-center sm:flex-row sm:gap-3 sm:px-6 sm:text-left"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 text-rose"
            >
              {f.icon}
            </svg>
            <div>
              <h3 className="text-[11px] font-medium text-plum sm:text-sm">{f.title}</h3>
              <p className="hidden text-xs text-muted sm:block">{f.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
