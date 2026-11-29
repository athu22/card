import {
  communitiesSettingsSchema,
  communityMembershipInputSchema,
  DEFAULT_VISIBLE_SECTIONS,
} from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { authorizeCardOwnerOrAdmin } from '@/lib/card-auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.db
    .from('card_communities')
    .select('*')
    .eq('card_id', id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    communities: data ?? [],
    settings: {
      communities_title: auth.card.communities_title || 'Communities & Associations',
      communities_layout: auth.card.communities_layout === 'scroll' ? 'scroll' : 'grid',
      section_enabled: auth.card.visible_sections?.communities !== false,
    },
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  if (!rawBody) {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = communityMembershipInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const v = parsed.data;

  // Determine next sort_order if not explicitly set
  const { data: existingRows } = await auth.db
    .from('card_communities')
    .select('sort_order')
    .eq('card_id', id)
    .order('sort_order', { ascending: false })
    .limit(1);

  const maxSort = existingRows?.[0]?.sort_order ?? -1;
  const sortOrder =
    typeof rawBody.sort_order === 'number' ? v.sort_order : Math.max(0, maxSort + 1);

  const { data, error } = await auth.db
    .from('card_communities')
    .insert({
      card_id: id,
      user_id: auth.card.user_id,
      name: v.name,
      short_code: v.short_code || null,
      logo_url: v.logo_url || null,
      chapter_name: v.chapter_name || null,
      member_name: v.member_name || null,
      membership_id: v.membership_id || null,
      show_membership_id: v.show_membership_id,
      designation: v.designation || null,
      start_year: v.start_year ?? null,
      description: v.description || null,
      website_url: v.website_url || null,
      is_visible: v.is_visible,
      sort_order: sortOrder,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ membership: data }, { status: 201 });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  if (!rawBody) {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  // 1. Optional reorder
  if (Array.isArray(rawBody.orderedIds)) {
    const orderedIds = rawBody.orderedIds.filter(
      (item: unknown): item is string => typeof item === 'string' && item.length > 0
    );
    await Promise.all(
      orderedIds.map((membershipId: string, index: number) =>
        auth.db
          .from('card_communities')
          .update({ sort_order: index })
          .eq('id', membershipId)
          .eq('card_id', id)
      )
    );
  }

  // 2. Optional section settings update
  if (
    rawBody.communities_title !== undefined ||
    rawBody.communities_layout !== undefined ||
    rawBody.section_enabled !== undefined
  ) {
    const parsedSettings = communitiesSettingsSchema.partial().safeParse(rawBody);
    if (!parsedSettings.success) {
      return NextResponse.json(
        { error: parsedSettings.error.issues[0]?.message || 'Invalid settings' },
        { status: 400 }
      );
    }

    const cardUpdate: Record<string, unknown> = {};
    if (parsedSettings.data.communities_title !== undefined) {
      cardUpdate.communities_title = parsedSettings.data.communities_title;
    }
    if (parsedSettings.data.communities_layout !== undefined) {
      cardUpdate.communities_layout = parsedSettings.data.communities_layout;
    }
    if (parsedSettings.data.section_enabled !== undefined) {
      cardUpdate.visible_sections = {
        ...DEFAULT_VISIBLE_SECTIONS,
        ...(auth.card.visible_sections || {}),
        communities: parsedSettings.data.section_enabled,
      };
    }

    if (Object.keys(cardUpdate).length > 0) {
      const { error: cardErr } = await auth.db
        .from('cards')
        .update(cardUpdate)
        .eq('id', id);
      if (cardErr) {
        return NextResponse.json({ error: cardErr.message }, { status: 500 });
      }
    }
  }

  const { data, error } = await auth.db
    .from('card_communities')
    .select('*')
    .eq('card_id', id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ communities: data ?? [] });
}
