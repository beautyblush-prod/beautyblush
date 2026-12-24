import { requireAdmin } from '@/lib/admin-auth';
import { syncProductStock } from '@/lib/product-stock';
import { getSupabaseAdmin } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

interface OptionValue {
  value: string;
  color_hex: string | null;
}
interface Option {
  name: string;
  values: OptionValue[];
}

const MAX_OPTIONS = 3;
const MAX_COMBINATIONS = 100;

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function cleanOptions(raw: unknown): { options?: Option[]; error?: string } {
  if (!Array.isArray(raw)) return { error: 'options must be a list' };
  if (raw.length > MAX_OPTIONS) return { error: `Maximum ${MAX_OPTIONS} variant types` };

  const options: Option[] = [];
  const names = new Set<string>();

  for (const o of raw) {
    const name = String(o?.name ?? '').trim();
    if (!name) return { error: 'Every variant type needs a name' };
    if (names.has(name.toLowerCase())) return { error: `"${name}" is added twice` };
    names.add(name.toLowerCase());

    if (!Array.isArray(o.values) || o.values.length === 0) {
      return { error: `"${name}" needs at least one option` };
    }

    const seen = new Set<string>();
    const values: OptionValue[] = [];
    for (const v of o.values) {
      const value = String(v?.value ?? '').trim();
      if (!value) return { error: `"${name}" has an empty option` };
      if (seen.has(value.toLowerCase())) return { error: `"${value}" is added twice in ${name}` };
      seen.add(value.toLowerCase());

      const hex = v?.color_hex ? String(v.color_hex).trim() : null;
      if (hex && !/^#[0-9a-fA-F]{6}$/.test(hex)) return { error: 'Color must be like #FF5A8A' };
      values.push({ value, color_hex: hex });
    }
    options.push({ name, values });
  }
  return { options };
}

function combinations(options: Option[]): Record<string, string>[] {
  if (options.length === 0) return [];
  let combos: Record<string, string>[] = [{}];
  for (const opt of options) {
    combos = combos.flatMap(c => opt.values.map(v => ({ ...c, [opt.name]: v.value })));
  }
  return combos;
}

const keyOf = (names: string[], values: Record<string, string>) => names.map(n => values[n] ?? '').join('\u0001');

export async function PUT(request: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const { id } = await params;

  const body = await request.json();
  const cleaned = cleanOptions(body.options);
  if (!cleaned.options) return fail(cleaned.error ?? 'Invalid options');
  const options = cleaned.options;

  const combos = combinations(options);
  if (combos.length > MAX_COMBINATIONS) {
    return fail(`Too many combinations (${combos.length}). Maximum is ${MAX_COMBINATIONS}`);
  }

  const supabase = getSupabaseAdmin();

  const { data: product } = await supabase.from('products').select('id').eq('id', id).maybeSingle();
  if (!product) return fail('Product not found', 404);

  const { data: existing, error: loadError } = await supabase
    .from('product_variants')
    .select('id, name, options, display_order')
    .eq('product_id', id);
  if (loadError) return fail(loadError.message, 500);

  const names = options.map(o => o.name);
  const byKey = new Map((existing ?? []).map(v => [keyOf(names, v.options ?? {}), v] as const));
  const wanted = new Set(combos.map(c => keyOf(names, c)));

  // Remove combinations that no longer exist
  const removeIds = (existing ?? []).filter(v => !wanted.has(keyOf(names, v.options ?? {}))).map(v => v.id);
  if (removeIds.length > 0) {
    const { error: delError } = await supabase.from('product_variants').delete().in('id', removeIds);
    if (delError) return fail(delError.message, 500);
  }

  // Keep existing ones (stock stays), add the new ones with stock 0
  const toInsert: Record<string, unknown>[] = [];
  for (let i = 0; i < combos.length; i++) {
    const combo = combos[i];
    const label = names.map(n => combo[n]).join(' / ');
    const found = byKey.get(keyOf(names, combo));

    if (!found) {
      toInsert.push({
        product_id: id,
        name: label,
        options: combo,
        stock_quantity: 0,
        is_in_stock: false,
        display_order: i,
      });
    } else if (found.name !== label || found.display_order !== i) {
      const { error: upError } = await supabase
        .from('product_variants')
        .update({ name: label, display_order: i })
        .eq('id', found.id);
      if (upError) return fail(upError.message, 500);
    }
  }
  if (toInsert.length > 0) {
    const { error: insError } = await supabase.from('product_variants').insert(toInsert);
    if (insError) return fail(insError.message, 500);
  }

  const { error: optError } = await supabase.from('products').update({ options }).eq('id', id);
  if (optError) return fail(optError.message, 500);

  await syncProductStock(supabase, id);

  const { data: variants } = await supabase.from('product_variants').select('*').eq('product_id', id).order('display_order');

  return NextResponse.json({ success: true, data: { options, variants: variants ?? [] } });
}
