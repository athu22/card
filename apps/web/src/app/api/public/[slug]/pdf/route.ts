import { buildCardPdfContent, type BusinessCard } from '@smartcard/shared';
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
  const pdfContent = buildCardPdfContent(card, publicUrl);

  return new NextResponse(Buffer.from(pdfContent, 'utf-8'), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${card.slug || 'digital-card'}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
