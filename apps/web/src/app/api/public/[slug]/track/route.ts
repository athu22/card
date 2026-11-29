import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const ALLOWED_EVENTS = new Set([
  'view',
  'whatsapp_click',
  'save_contact',
  'link_click',
  'qr_scan',
]);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = (await request.json().catch(() => ({}))) as {
      event_type?: string;
      referrer?: string | null;
    };

    const eventType = body.event_type || 'view';
    if (!ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const userAgent = request.headers.get('user-agent');
    const { error } = await supabase.rpc('track_card_event', {
      p_slug: slug,
      p_event_type: eventType,
      p_referrer: body.referrer ?? null,
      p_user_agent: userAgent,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Tracking error' },
      { status: 500 }
    );
  }
}
