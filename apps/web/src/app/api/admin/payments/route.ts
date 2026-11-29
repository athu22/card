import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';

export async function POST(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const body = (await request.json().catch(() => null)) as {
      user_id?: string;
      plan_name?: string;
      amount?: number;
      currency?: string;
      payment_method?: string;
      provider_ref?: string | null;
      payment_status?: 'paid' | 'pending' | 'failed' | 'refunded';
      subscription_status?: 'active' | 'expired' | 'cancelled' | 'trial';
    } | null;

    if (!body?.user_id || !body?.plan_name) {
      return NextResponse.json(
        { error: 'Customer and plan name are required' },
        { status: 400 }
      );
    }

    const paymentStatus = body.payment_status || 'paid';
    const subStatus = body.subscription_status || 'active';

    const { data, error } = await gate.admin
      .from('payment_transactions')
      .insert({
        user_id: body.user_id,
        plan_name: body.plan_name.trim(),
        amount: Number(body.amount ?? 0),
        currency: body.currency?.trim().toUpperCase() || 'INR',
        payment_method: body.payment_method?.trim() || 'upi',
        provider_ref: body.provider_ref?.trim() || null,
        payment_status: paymentStatus,
        subscription_status: subStatus,
        paid_at: paymentStatus === 'paid' ? new Date().toISOString() : null,
      })
      .select('*, customer:profiles(id, email, full_name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ transaction: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create payment' },
      { status: 500 }
    );
  }
}
