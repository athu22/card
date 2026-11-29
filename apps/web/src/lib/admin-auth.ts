import type { AdminProfileRecord } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from './supabase/admin';
import { createServerSupabaseClient } from './supabase/server';

export interface AdminSessionResult {
  authenticated: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  profile: AdminProfileRecord | null;
  error?: string;
}

export async function verifyAdminSession(): Promise<AdminSessionResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      authenticated: false,
      isAdmin: false,
      userEmail: null,
      profile: null,
      error: 'Supabase environment variables are not configured.',
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authenticated: false,
      isAdmin: false,
      userEmail: null,
      profile: null,
    };
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const { data: profile, error } = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error || !profile) {
      return {
        authenticated: true,
        isAdmin: false,
        userEmail: user.email ?? null,
        profile: null,
        error: error?.message || 'Profile row not found in public.profiles',
      };
    }

    const typed = profile as AdminProfileRecord;
    const isAuthorizedAdmin = typed.role === 'admin' && !typed.is_blocked;

    return {
      authenticated: true,
      isAdmin: isAuthorizedAdmin,
      userEmail: user.email ?? typed.email ?? null,
      profile: typed,
      error: typed.is_blocked ? 'This administrator account has been blocked.' : undefined,
    };
  } catch (err) {
    return {
      authenticated: true,
      isAdmin: false,
      userEmail: user.email ?? null,
      profile: null,
      error: err instanceof Error ? err.message : 'Unable to verify admin role',
    };
  }
}

export async function requireSuperAdmin(): Promise<
  | { ok: true; admin: ReturnType<typeof getSupabaseAdminClient>; profile: AdminProfileRecord }
  | { ok: false; response: NextResponse }
> {
  const auth = await verifyAdminSession();
  if (!auth.authenticated) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (!auth.isAdmin || !auth.profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: auth.error || 'Forbidden: Super Admin access required' },
        { status: 403 }
      ),
    };
  }
  return { ok: true, admin: getSupabaseAdminClient(), profile: auth.profile };
}
