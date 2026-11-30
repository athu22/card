import { cardReviewInputSchema } from '@smartcard/shared';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const rawBody = await request.json().catch(() => null);
    if (!rawBody) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const parsed = cardReviewInputSchema.safeParse({
      reviewer_name: rawBody.reviewer_name,
      rating: typeof rawBody.rating === 'string' ? Number(rawBody.rating) : rawBody.rating,
      comment: rawBody.comment,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid review fields' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
    }

    const { data: reviewId, error } = await supabase.rpc('submit_card_review', {
      p_slug: slug,
      p_reviewer_name: parsed.data.reviewer_name,
      p_rating: parsed.data.rating,
      p_comment: parsed.data.comment,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      {
        ok: true,
        review: {
          id: typeof reviewId === 'string' ? reviewId : `review-${Date.now()}`,
          card_id: '',
          reviewer_name: parsed.data.reviewer_name,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
          created_at: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit review' },
      { status: 500 }
    );
  }
}
