import { sanitizePublicCommunities } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      { error: 'Database connection not configured' },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { error: 'Digital card not found or deactivated' },
      { status: 404 }
    );
  }

  let communities = [] as ReturnType<typeof sanitizePublicCommunities>;
  try {
    const { data: commRows } = await supabase
      .from('card_communities')
      .select(
        'id, card_id, name, short_code, logo_url, chapter_name, member_name, membership_id, show_membership_id, designation, start_year, description, website_url, is_visible, sort_order'
      )
      .eq('card_id', data.id)
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    communities = sanitizePublicCommunities(commRows);
  } catch {
    communities = [];
  }

  return NextResponse.json({ card: { ...data, communities } });
}
