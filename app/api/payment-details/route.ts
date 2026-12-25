import { getSupabaseAdmin } from '@/lib/supabase';
import { NextResponse } from 'next/server';

const PUBLIC_KEYS = [
  'bank_name',
  'account_title',
  'account_number',
  'iban',
  'payment_instructions',
  'jazzcash_number',
  'jazzcash_title',
];

export async function GET() {
  const { data, error } = await getSupabaseAdmin().from('site_settings').select('key, value').in('key', PUBLIC_KEYS);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  const details: Record<string, string> = {};
  for (const row of data ?? []) details[row.key] = row.value ?? '';
  return NextResponse.json({ success: true, data: details });
}
