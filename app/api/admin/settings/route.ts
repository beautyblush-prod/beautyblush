import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

// Only these keys can be saved. Add new ones here.
const ALLOWED_KEYS = ['bank_name', 'account_title', 'account_number', 'iban', 'payment_instructions'];

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { data, error: dbError } = await getSupabaseAdmin().from('site_settings').select('key, value');

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }

  const settings: Record<string, string> = {};
  for (const row of data ?? []) settings[row.key] = row.value ?? '';
  return NextResponse.json({ success: true, data: settings });
}

// Body: { bank_name: "...", iban: "..." } (any of the allowed keys)
export async function PUT(request: NextRequest) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const body = await request.json();
  const rows = Object.entries(body)
    .filter(([key]) => ALLOWED_KEYS.includes(key))
    .map(([key, value]) => ({ key, value: String(value ?? '').trim() }));

  if (rows.length === 0) {
    return NextResponse.json({ success: false, error: 'No valid settings sent' }, { status: 400 });
  }

  const { error: dbError } = await getSupabaseAdmin().from('site_settings').upsert(rows, { onConflict: 'key' });

  if (dbError) {
    return NextResponse.json({ success: false, error: dbError.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
