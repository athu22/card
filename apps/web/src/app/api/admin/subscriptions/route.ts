import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';

export async function POST(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const body = (await request.json().catch(() => null)) as {
      user_id?: string;
      plan_id?: string;
      plan_name?: string;
      plan_slug?: string;
      status?: 'active' | 'expired' | 'cancelled' | 'trial';
      duration_days?: number;
      expires_at?: string | null;
    } | null;

    if (!body?.user_id || !body?.plan_name) {
      return NextResponse.json(
        { error: 'Customer and plan name are required' },
        { status: 400 }
      );
    }

    const startsAt = new Date();
    const expiresAt =
      body.expires_at !== undefined
        ? body.expires_at
        : new Date(
            startsAt.getTime() + Math.max(1, Number(body.duration_days ?? 30)) * 86400000
          ).toISOString();

    const status = body.status || 'active';

    const { data, error } = await gate.admin
      .from('customer_subscriptions')
      .insert({
        user_id: body.user_id,
        plan_id: body.plan_id || null,
        plan_name: body.plan_name,
        status,
        starts_at: startsAt.toISOString(),
        expires_at: expiresAt,
      })
      .select('*, customer:profiles(id, email, full_name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Keep customer profile in sync
    await gate.admin
      .from('profiles')
      .update({
        plan: body.plan_slug || body.plan_name.toLowerCase(),
        subscription_status: status,
        subscription_expires_at: expiresAt,
      })
      .eq('id', body.user_id);

    return NextResponse.json({ subscription: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create subscription' },
      { status: 500 }
    );
  }
}
