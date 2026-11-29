import { NextResponse } from 'next/server';
import { verifyAdminSession } from './admin-auth';
import { getSupabaseAdminClient } from './supabase/admin';
import { createServerSupabaseClient } from './supabase/server';

export async function authorizeCardOwnerOrAdmin(cardId: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: 'Database not configured' }, { status: 503 }),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const adminSession = await verifyAdminSession();
  const db = adminSession.isAdmin ? getSupabaseAdminClient() : supabase;

  const { data: card, error } = await db
    .from('cards')
    .select('id, user_id, communities_title, communities_layout, visible_sections')
    .eq('id', cardId)
    .maybeSingle();

  if (error) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: error.message }, { status: 500 }),
    };
  }

  if (!card) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: 'Card not found' }, { status: 404 }),
    };
  }

  if (!adminSession.isAdmin && card.user_id !== user.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return {
    ok: true as const,
    db,
    user,
    isAdmin: adminSession.isAdmin,
    card: card as {
      id: string;
      user_id: string;
      communities_title?: string | null;
      communities_layout?: 'grid' | 'scroll' | null;
      visible_sections?: Record<string, boolean> | null;
    },
  };
}
