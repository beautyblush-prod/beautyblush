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
    <section className="border-y border-line">
      <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-line px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
        {features.map(f => (
          <div key={f.title} className="flex flex-col items-center px-6 py-8 text-center sm:py-10">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-gold"
            >
              {f.icon}
            </svg>
            <h3 className="mt-4 font-display text-xl text-plum">{f.title}</h3>
            <p className="mt-1 text-sm text-muted">{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
