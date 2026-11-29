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
      full_name?: string;
      phone?: string | null;
      plan?: string;
      subscription_status?: 'active' | 'expired' | 'cancelled' | 'trial';
      subscription_expires_at?: string | null;
      is_blocked?: boolean;
      blocked_reason?: string | null;
      deactivate_cards?: boolean;
    } | null;

    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (typeof body.full_name === 'string') updatePayload.full_name = body.full_name.trim();
    if (body.phone !== undefined) updatePayload.phone = body.phone?.trim() || null;
    if (typeof body.plan === 'string') updatePayload.plan = body.plan;
    if (body.subscription_status) {
      updatePayload.subscription_status = body.subscription_status;
    }
    if (body.subscription_expires_at !== undefined) {
      updatePayload.subscription_expires_at = body.subscription_expires_at || null;
    }
    if (typeof body.is_blocked === 'boolean') {
      updatePayload.is_blocked = body.is_blocked;
      updatePayload.blocked_reason = body.is_blocked
        ? body.blocked_reason?.trim() || 'Blocked by Super Admin'
        : null;
    }

    const { data, error } = await gate.admin
      .from('profiles')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (body.is_blocked && body.deactivate_cards) {
      await gate.admin
        .from('cards')
        .update({
          status: 'deactivated',
          deactivated_at: new Date().toISOString(),
        })
        .eq('user_id', id)
        .eq('status', 'published');
    }

    return NextResponse.json({ customer: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Customer update failed' },
      { status: 500 }
    );
  }
}
