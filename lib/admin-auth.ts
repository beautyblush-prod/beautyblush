import { getSupabaseAdmin } from '@/lib/supabase';
import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

const unauthorized = () => NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

export async function requireAdmin(request: NextRequest): Promise<{
  error: NextResponse | null;
  userId: string | null;
}> {
  // 1. Bearer token (admin pages send this)
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '');
    const {
      data: { user },
      error,
    } = await getSupabaseAdmin().auth.getUser(token);
    if (error || !user) return { error: unauthorized(), userId: null };
    return { error: null, userId: user.id };
  }

  // 2. Cookie session fallback
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll() {},
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return { error: unauthorized(), userId: null };
  return { error: null, userId: user.id };
}
