import { buildVCardContent, type BusinessCard } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { getPublicCardUrlForRequest } from '@/lib/public-card';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json({ error: 'Service unavailable' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: 'Card not found' }, { status: 404 });
  }

  const card = data as BusinessCard;
  const publicUrl = await getPublicCardUrlForRequest(card.slug || slug);
  const vcf = buildVCardContent(card, publicUrl);

  return new NextResponse(vcf, {
    status: 200,
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${card.slug || 'contact'}.vcf"`,
      'Cache-Control': 'no-store',
    },
  });
}
