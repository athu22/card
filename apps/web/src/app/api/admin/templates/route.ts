import { slugifyName } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';

export async function GET() {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const { data, error } = await gate.admin
      .from('templates')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ templates: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.name !== 'string' || !body.name.trim()) {
      return NextResponse.json({ error: 'Template name is required' }, { status: 400 });
    }

    const id =
      typeof body.id === 'string' && body.id.trim()
        ? slugifyName(body.id)
        : slugifyName(body.name);

    const payload = {
      id,
      name: body.name.trim(),
      category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Business',
      tier: body.tier === 'premium' ? 'premium' : 'free',
      description: typeof body.description === 'string' ? body.description.trim() : '',
      preview_image_url:
        typeof body.preview_image_url === 'string' && body.preview_image_url.trim()
          ? body.preview_image_url.trim()
          : null,
      preview_bg: typeof body.preview_bg === 'string' ? body.preview_bg : '#F8FAFC',
      preview_surface: typeof body.preview_surface === 'string' ? body.preview_surface : '#FFFFFF',
      preview_accent: typeof body.preview_accent === 'string' ? body.preview_accent : '#2563EB',
      preview_text: typeof body.preview_text === 'string' ? body.preview_text : '#0F172A',
      is_dark: Boolean(body.is_dark),
      default_font: typeof body.default_font === 'string' ? body.default_font : 'sans',
      default_button_style:
        typeof body.default_button_style === 'string' ? body.default_button_style : 'rounded',
      layout_variant:
        typeof body.layout_variant === 'string' ? body.layout_variant : 'classic',
      is_active: body.is_active === undefined ? true : Boolean(body.is_active),
      sort_order: typeof body.sort_order === 'number' ? body.sort_order : 10,
    };

    const { data, error } = await gate.admin
      .from('templates')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ template: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create template' },
      { status: 500 }
    );
  }
}
