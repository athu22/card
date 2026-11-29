import { computeExpiryIsoFromYears } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const { id } = await params;
    const body = (await request.json().catch(() => null)) as {
      status?: 'draft' | 'published' | 'deactivated';
      template_id?: string;
      is_featured?: boolean;
      validity_years?: number | null;
      activate_app?: boolean;
      deactivate_app?: boolean;
    } | null;

    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    let computedExpiresAt: string | null | undefined = undefined;

    if (body.status) {
      updatePayload.status = body.status;
      if (body.status === 'published') {
        updatePayload.published_at = new Date().toISOString();
        updatePayload.deactivated_at = null;
        if (body.validity_years !== undefined) {
          const yrs =
            typeof body.validity_years === 'number' && body.validity_years > 0
              ? Math.min(50, Math.round(body.validity_years))
              : null;
          computedExpiresAt = yrs ? computeExpiryIsoFromYears(yrs) : null;
          updatePayload.validity_years = yrs;
          updatePayload.expires_at = computedExpiresAt;
        }
      } else if (body.status === 'deactivated') {
        updatePayload.deactivated_at = new Date().toISOString();
      }
    }
    if (body.template_id) {
      updatePayload.template_id = body.template_id;
    }
    if (typeof body.is_featured === 'boolean') {
      updatePayload.is_featured = body.is_featured;
    }

    let { data, error } = await gate.admin
      .from('cards')
      .update(updatePayload)
      .eq('id', id)
      .select('*, owner:profiles(id, email, full_name)')
      .single();

    if (error && (error.message.includes('expires_at') || error.message.includes('validity_years'))) {
      const { validity_years: _vy, expires_at: _ea, ...legacyPayload } = updatePayload;
      const retry = await gate.admin
        .from('cards')
        .update(legacyPayload)
        .eq('id', id)
        .select('*, owner:profiles(id, email, full_name)')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || 'Card not found' },
        { status: 500 }
      );
    }

    const ownerId = (data as { user_id?: string }).user_id;
    if (ownerId) {
      if (body.status === 'published' && body.activate_app !== false && computedExpiresAt !== undefined) {
        await gate.admin
          .from('profiles')
          .update({
            subscription_status: 'active',
            subscription_expires_at: computedExpiresAt,
            is_blocked: false,
            blocked_reason: null,
          })
          .eq('id', ownerId);
      } else if (body.status === 'deactivated' && body.deactivate_app) {
        await gate.admin
          .from('profiles')
          .update({
            subscription_status: 'expired',
          })
          .eq('id', ownerId);
      }
    }

    return NextResponse.json({ card: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin update failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const { id } = await params;
    const { error } = await gate.admin.from('cards').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin delete failed' },
      { status: 500 }
    );
  }
}
