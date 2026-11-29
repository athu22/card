import { cardInputSchema } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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

  const parsed = cardInputSchema.partial().safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  for (const nullableKey of [
    'company',
    'business_category',
    'tagline',
    'bio',
    'email',
    'phone',
    'whatsapp',
    'website',
    'address',
    'google_maps_url',
    'avatar_url',
    'cover_url',
    'logo_url',
  ] as const) {
    if (updateData[nullableKey] === '') {
      updateData[nullableKey] = null;
    }
  }
  if (rawBody.status === 'published') {
    updateData.status = 'published';
    updateData.published_at = new Date().toISOString();
    updateData.deactivated_at = null;
  } else if (rawBody.status === 'deactivated') {
    updateData.status = 'deactivated';
    updateData.deactivated_at = new Date().toISOString();
  }

  delete updateData.preferred_slug;

  const { data, error } = await supabase
    .from('cards')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Card not found' }, { status: 404 });
  }

  return NextResponse.json({ card: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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

  const { error } = await supabase
    .from('cards')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
