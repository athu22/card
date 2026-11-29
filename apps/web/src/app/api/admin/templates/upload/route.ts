import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/admin-auth';

export async function POST(request: Request) {
  try {
    const gate = await requireSuperAdmin();
    if (!gate.ok) return gate.response;

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const filePath = `templates/preview-${Date.now()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error } = await gate.admin.storage
      .from('card-media')
      .upload(filePath, arrayBuffer, {
        contentType: file.type || 'image/png',
        upsert: true,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data } = gate.admin.storage.from('card-media').getPublicUrl(filePath);
    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Preview upload failed' },
      { status: 500 }
    );
  }
}
