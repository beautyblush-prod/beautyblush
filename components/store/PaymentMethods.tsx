export type PaymentMethod = 'cod' | 'bank' | 'jazzcash';

interface Props {
  value: PaymentMethod;
  onChange: (value: PaymentMethod) => void;
  details: Record<string, string>;
}

export default function PaymentMethods({ value, onChange, details }: Props) {
  const methods = [
    { id: 'cod' as const, title: 'Cash on delivery', show: true, rows: [] },
    {
      id: 'bank' as const,
      title: 'Bank transfer',
      show: Boolean(details.account_number || details.iban),
      rows: [
        ['Bank', details.bank_name],
        ['Account title', details.account_title],
        ['Account number', details.account_number],
        ['IBAN', details.iban],
      ],
    },
    {
      id: 'jazzcash' as const,
      title: 'JazzCash',
      show: Boolean(details.jazzcash_number),
      rows: [
        ['Account title', details.jazzcash_title],
        ['Number', details.jazzcash_number],
      ],
    },
  ];

  return (
    <div className="space-y-3">
      {methods
        .filter(m => m.show)
        .map(m => {
          const selected = value === m.id;
          return (
            <div key={m.id} className={`border ${selected ? 'border-berry bg-blush-pale' : 'border-line'}`}>
              <label className="flex cursor-pointer items-center gap-3 p-4">
                <input
                  type="radio"
                  name="payment_method"
                  checked={selected}
                  onChange={() => onChange(m.id)}
                  className="accent-berry"
                />
                <span className="text-sm font-medium text-plum">{m.title}</span>
              </label>

              {selected && m.id !== 'cod' && (
                <div className="space-y-1 px-4 pb-4 text-sm">
                  {m.rows
                    .filter(([, val]) => val)
                    .map(([label, val]) => (
                      <p key={label} className="flex gap-2">
                        <span className="w-32 shrink-0 text-muted">{label}</span>
                        <span className="break-all text-plum">{val}</span>
                      </p>
                    ))}
                  {details.payment_instructions && <p className="pt-2 text-muted">{details.payment_instructions}</p>}
                  <p className="pt-2 text-muted">Upload your receipt after placing the order.</p>
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}
