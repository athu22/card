import { buildPublicCardUrl, cardInputSchema, slugifyName } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ cards: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  if (!rawBody) {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = cardInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const publish = Boolean(rawBody.publish);
  const slugBase = slugifyName(v.preferred_slug || v.full_name);

  const { data: uniqueSlug, error: slugErr } = await supabase.rpc(
    'generate_unique_card_slug',
    { p_base_text: slugBase, p_exclude_id: null }
  );

  if (slugErr || !uniqueSlug) {
    return NextResponse.json(
      { error: slugErr?.message || 'Failed to generate unique slug' },
      { status: 500 }
    );
  }

  const now = new Date().toISOString();
  const { data: created, error } = await supabase
    .from('cards')
    .insert({
      user_id: user.id,
      slug: uniqueSlug,
      status: publish ? 'published' : 'draft',
      template_id: v.template_id,
      full_name: v.full_name,
      job_title: v.job_title,
      company: v.company || null,
      business_category: v.business_category || null,
      tagline: v.tagline || null,
      bio: v.bio || null,
      email: v.email || null,
      phone: v.phone || null,
      whatsapp: v.whatsapp || null,
      website: v.website || null,
      address: v.address || null,
      google_maps_url: v.google_maps_url || null,
      avatar_url: v.avatar_url || null,
      cover_url: v.cover_url || null,
      logo_url: v.logo_url || null,
      gallery_urls: v.gallery_urls,
      accent_color: v.accent_color,
      font_family: v.font_family,
      button_style: v.button_style,
      visible_sections: v.visible_sections,
      social_links: v.social_links,
      services: v.services,
      products: v.products,
      published_at: publish ? now : null,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdomain.com';
  return NextResponse.json(
    {
      card: created,
      publicUrl: buildPublicCardUrl(baseUrl, created.slug),
    },
    { status: 201 }
  );
}
