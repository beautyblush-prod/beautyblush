'use client';

import { useEffect, useState, type FormEvent } from 'react';

interface Props {
  orderNumber: string;
  phone: string;
  method: 'bank' | 'jazzcash';
  total: number;
}

export default function ReceiptUpload({ orderNumber, phone, method, total }: Props) {
  const [details, setDetails] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/payment-details')
      .then(res => res.json())
      .then(res => res.success && setDetails(res.data))
      .catch(() => {});
  }, []);

  const rows =
    method === 'bank'
      ? [
          ['Bank', details.bank_name],
          ['Account title', details.account_title],
          ['Account number', details.account_number],
          ['IBAN', details.iban],
        ]
      : [
          ['Account title', details.jazzcash_title],
          ['JazzCash number', details.jazzcash_number],
        ];

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file) return setError('Choose a receipt file');
    if (file.size > 4 * 1024 * 1024) return setError('Receipt must be under 4 MB');

    setError('');
    setStatus('uploading');

    const body = new FormData();
    body.append('order_number', orderNumber);
    body.append('phone', phone);
    body.append('file', file);

    try {
      const res = await fetch('/api/orders/receipt', { method: 'POST', body });
      const result = await res.json();
      if (!result.success) {
        setError(result.error);
        setStatus('idle');
        return;
      }
      setStatus('done');
    } catch {
      setError('Upload failed. Please try again.');
      setStatus('idle');
    }
  }

  return (
    <div className="mt-6 border border-line p-4 text-left text-sm">
      <p className="mb-3 font-medium text-plum">Amount to pay: Rs {total.toLocaleString('en-PK')}</p>

      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <p key={label} className="flex gap-2">
            <span className="w-32 shrink-0 text-muted">{label}</span>
            <span className="break-all text-plum">{value}</span>
          </p>
        ))}

      {status === 'done' ? (
        <p className="mt-4 bg-blush-pale p-3 text-plum">Receipt received, we'll verify it.</p>
      ) : (
        <form onSubmit={upload} className="mt-4 border-t border-line pt-4">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={e => setFile(e.target.files?.[0] ?? null)}
            className="w-full cursor-pointer border border-dashed border-rose bg-cream p-3 text-sm text-muted file:mr-3 file:cursor-pointer file:border file:border-berry file:bg-white file:px-4 file:py-2 file:text-berry hover:file:bg-blush-pale"
          />
          {error && (
            <p role="alert" className="mt-2 text-rose">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={status === 'uploading'}
            className="mt-3 w-full bg-berry py-3 text-white hover:bg-berry-hover disabled:opacity-60"
          >
            {status === 'uploading' ? 'Uploading...' : 'Upload receipt'}
          </button>
        </form>
      )}
    </div>
  );
}
