export default function SectionHeader({ label, title }: { label: string; title: string }) {
  return (
    <div className="mb-8 text-center sm:mb-10">
      <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-gold">{label}</p>
      <h2 className="mt-2 font-display text-3xl text-plum sm:text-4xl">{title}</h2>
      <div className="mx-auto mt-4 h-px w-12 bg-gold" />
    </div>
  );
}
