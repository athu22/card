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
      status?: 'active' | 'expired' | 'cancelled' | 'trial';
      expires_at?: string | null;
      extend_days?: number;
    } | null;

    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { data: existing, error: fetchErr } = await gate.admin
      .from('customer_subscriptions')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    let nextExpiresAt = existing.expires_at as string | null;
    if (body.expires_at !== undefined) {
      nextExpiresAt = body.expires_at;
    } else if (typeof body.extend_days === 'number' && body.extend_days > 0) {
      const base =
        nextExpiresAt && new Date(nextExpiresAt).getTime() > Date.now()
          ? new Date(nextExpiresAt).getTime()
          : Date.now();
      nextExpiresAt = new Date(base + body.extend_days * 86400000).toISOString();
    }

    const nextStatus = body.status || existing.status;

    const { data, error } = await gate.admin
      .from('customer_subscriptions')
      .update({
        status: nextStatus,
        expires_at: nextExpiresAt,
      })
      .eq('id', id)
      .select('*, customer:profiles(id, email, full_name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await gate.admin
      .from('profiles')
      .update({
        subscription_status: nextStatus,
        subscription_expires_at: nextExpiresAt,
      })
      .eq('id', existing.user_id);

    return NextResponse.json({ subscription: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Subscription update failed' },
      { status: 500 }
    );
  }
}
