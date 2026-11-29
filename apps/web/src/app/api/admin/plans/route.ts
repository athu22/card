import { slugifyName } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';

export async function GET() {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const { data, error } = await gate.admin
      .from('subscription_plans')
      .select('*')
      .order('price', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ plans: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load plans' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const body = (await request.json().catch(() => null)) as {
      name?: string;
      slug?: string;
      description?: string;
      price?: number;
      currency?: string;
      duration_days?: number;
      features?: string[];
      is_active?: boolean;
    } | null;

    if (!body || !body.name?.trim()) {
      return NextResponse.json({ error: 'Plan name is required' }, { status: 400 });
    }

    const slug = slugifyName(body.slug?.trim() || body.name);
    const { data, error } = await gate.admin
      .from('subscription_plans')
      .insert({
        slug,
        name: body.name.trim(),
        description: body.description?.trim() || null,
        price: Number(body.price ?? 0),
        currency: body.currency?.trim().toUpperCase() || 'INR',
        duration_days: Math.max(1, Number(body.duration_days ?? 30)),
        features: Array.isArray(body.features) ? body.features : [],
        is_active: body.is_active === undefined ? true : Boolean(body.is_active),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ plan: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create plan' },
      { status: 500 }
    );
  }
}
