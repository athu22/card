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
    } | null;

    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (body.status) {
      updatePayload.status = body.status;
      if (body.status === 'published') {
        updatePayload.published_at = new Date().toISOString();
        updatePayload.deactivated_at = null;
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

    const { data, error } = await gate.admin
      .from('cards')
      .update(updatePayload)
      .eq('id', id)
      .select('*, owner:profiles(id, email, full_name)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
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
