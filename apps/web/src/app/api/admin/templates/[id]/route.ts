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

    const allowedKeys = [
      'name',
      'category',
      'tier',
      'description',
      'preview_image_url',
      'preview_bg',
      'preview_surface',
      'preview_accent',
      'preview_text',
      'is_dark',
      'default_font',
      'default_button_style',
      'layout_variant',
      'is_active',
      'sort_order',
    ] as const;

    const updatePayload: Record<string, unknown> = {};
    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        updatePayload[key] = body[key] === '' && key === 'preview_image_url' ? null : body[key];
      }
    }

    const { data, error } = await gate.admin
      .from('templates')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ template: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update template' },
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
    const { error } = await gate.admin.from('templates').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete template' },
      { status: 500 }
    );
  }
}
