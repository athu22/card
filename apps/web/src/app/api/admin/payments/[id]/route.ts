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
      payment_status?: 'paid' | 'pending' | 'failed' | 'refunded';
      subscription_status?: 'active' | 'expired' | 'cancelled' | 'trial';
    } | null;

    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (body.payment_status) {
      updatePayload.payment_status = body.payment_status;
      if (body.payment_status === 'paid') {
        updatePayload.paid_at = new Date().toISOString();
      }
    }
    if (body.subscription_status) {
      updatePayload.subscription_status = body.subscription_status;
    }

    const { data, error } = await gate.admin
      .from('payment_transactions')
      .update(updatePayload)
      .eq('id', id)
      .select('*, customer:profiles(id, email, full_name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ transaction: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment update failed' },
      { status: 500 }
    );
  }
}
