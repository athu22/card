import { communityMembershipInputSchema } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { authorizeCardOwnerOrAdmin } from '@/lib/card-auth';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; membershipId: string }> }
) {
  const { id, membershipId } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  if (!rawBody) {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = communityMembershipInputSchema.partial().safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  for (const nullableKey of [
    'short_code',
    'logo_url',
    'chapter_name',
    'member_name',
    'membership_id',
    'designation',
    'description',
    'website_url',
  ] as const) {
    if (updateData[nullableKey] === '') {
      updateData[nullableKey] = null;
    }
  }

  const { data, error } = await auth.db
    .from('card_communities')
    .update(updateData)
    .eq('id', membershipId)
    .eq('card_id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Membership not found' }, { status: 404 });
  }

  return NextResponse.json({ membership: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; membershipId: string }> }
) {
  const { id, membershipId } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const { error } = await auth.db
    .from('card_communities')
    .delete()
    .eq('id', membershipId)
    .eq('card_id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
