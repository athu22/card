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
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (typeof body.name === 'string') updatePayload.name = body.name.trim();
    if (body.description !== undefined) {
      updatePayload.description = typeof body.description === 'string' ? body.description.trim() || null : null;
    }
    if (body.price !== undefined) updatePayload.price = Number(body.price);
    if (typeof body.currency === 'string') updatePayload.currency = body.currency.trim().toUpperCase();
    if (body.duration_days !== undefined) {
      updatePayload.duration_days = Math.max(1, Number(body.duration_days));
    }
    if (Array.isArray(body.features)) updatePayload.features = body.features;
    if (typeof body.is_active === 'boolean') updatePayload.is_active = body.is_active;

    const { data, error } = await gate.admin
      .from('subscription_plans')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ plan: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update plan' },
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
    const { error } = await gate.admin.from('subscription_plans').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete plan' },
      { status: 500 }
    );
  }
}
