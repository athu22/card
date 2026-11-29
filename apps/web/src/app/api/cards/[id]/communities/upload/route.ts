import { NextResponse } from 'next/server';
import { authorizeCardOwnerOrAdmin } from '@/lib/card-auth';

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const { data: files, error } = await auth.db.storage
    .from('card-media')
    .list(auth.card.user_id, {
      limit: 30,
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const urls = (files ?? [])
    .filter((f) => f.name && /\.(jpg|jpeg|png|webp|gif)$/i.test(f.name))
    .map((f) => {
      const { data } = auth.db.storage
        .from('card-media')
        .getPublicUrl(`${auth.card.user_id}/${f.name}`);
      return { name: f.name, url: data.publicUrl };
    });

  return NextResponse.json({ images: urls });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await authorizeCardOwnerOrAdmin(id);
  if (!auth.ok) return auth.response;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
  }

  const ext = ALLOWED_MIME_EXT[file.type.toLowerCase()];
  if (!ext) {
    return NextResponse.json(
      { error: 'Only JPEG, PNG, WebP, or GIF images are allowed.' },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: 'Image must be 5 MB or smaller.' },
      { status: 400 }
    );
  }

  const suffix = Math.random().toString(36).slice(2, 7);
  const filePath = `${auth.card.user_id}/community-${Date.now()}-${suffix}.${ext}`;
  const arrayBuffer = await file.arrayBuffer();

  const { error } = await auth.db.storage
    .from('card-media')
    .upload(filePath, arrayBuffer, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data } = auth.db.storage.from('card-media').getPublicUrl(filePath);
  return NextResponse.json({ url: data.publicUrl }, { status: 201 });
}
