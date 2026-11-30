import {
  buildPublicCardUrl,
  isExpiredTimestamp,
  normalizeUrl,
  resolveGoogleMapsEmbedUrl,
  sanitizePublicCommunities,
  type BusinessCard,
  type CardReview,
  type CardStatus,
  type PublicCommunityMembership,
} from '@smartcard/shared';
import { headers } from 'next/headers';
import { getSupabaseAdminClient } from './supabase/admin';
import { createServerSupabaseClient } from './supabase/server';

export type PublicCardLookup =
  | { state: 'published'; card: BusinessCard }
  | { state: 'inactive'; status: Exclude<CardStatus, 'published'> }
  | { state: 'not_found' };

export async function resolveRequestSiteUrl(): Promise<string> {
  try {
    const hdrs = await headers();
    const forwardedHost = hdrs.get('x-forwarded-host');
    const host = forwardedHost || hdrs.get('host');
    if (host) {
      const proto =
        hdrs.get('x-forwarded-proto') ||
        (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
      return `${proto}://${host}`.replace(/\/+$/, '');
    }
  } catch {
    // Fallback outside request context
  }

  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdomain.com').replace(/\/+$/, '');
}

export async function getPublicCardUrlForRequest(slug: string): Promise<string> {
  const baseUrl = await resolveRequestSiteUrl();
  return buildPublicCardUrl(baseUrl, slug);
}

const SHORT_MAP_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl', 'g.co']);

async function resolveCardMapEmbedUrl(
  googleMapsUrl: string | null | undefined,
  address: string | null | undefined
): Promise<string | null> {
  const direct = resolveGoogleMapsEmbedUrl(googleMapsUrl, null);
  if (direct) return direct;

  const raw = googleMapsUrl?.trim();
  if (raw) {
    try {
      const parsed = new URL(normalizeUrl(raw));
      if (SHORT_MAP_HOSTS.has(parsed.hostname.toLowerCase())) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        try {
          const res = await fetch(parsed.toString(), {
            method: 'HEAD',
            redirect: 'follow',
            signal: controller.signal,
          });
          const resolvedEmbed = resolveGoogleMapsEmbedUrl(res.url, address);
          if (resolvedEmbed) return resolvedEmbed;
        } finally {
          clearTimeout(timer);
        }
      }
    } catch {
      // Ignore network/timeout errors and fall back to address
    }
  }

  return resolveGoogleMapsEmbedUrl(null, address);
}

async function attachPublicCommunities(
  client: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>> | ReturnType<typeof getSupabaseAdminClient>,
  card: BusinessCard
): Promise<BusinessCard> {
  const mapEmbedPromise = resolveCardMapEmbedUrl(card.google_maps_url, card.address);
  try {
    const [{ data, error }, reviewsRes, mapEmbedUrl] = await Promise.all([
      client
        .from('card_communities')
        .select(
          'id, card_id, name, short_code, logo_url, chapter_name, member_name, membership_id, show_membership_id, designation, start_year, description, website_url, is_visible, sort_order'
        )
        .eq('card_id', card.id)
        .eq('is_visible', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      client
        .from('card_reviews')
        .select('id, card_id, reviewer_name, rating, comment, created_at')
        .eq('card_id', card.id)
        .eq('is_visible', true)
        .order('created_at', { ascending: false })
        .limit(50),
      mapEmbedPromise,
    ]);

    const reviews: CardReview[] =
      !reviewsRes.error && Array.isArray(reviewsRes.data)
        ? (reviewsRes.data as CardReview[])
        : [];

    if (error || !data) {
      return { ...card, communities: [], reviews, map_embed_url: mapEmbedUrl };
    }

    const sanitized: PublicCommunityMembership[] = sanitizePublicCommunities(data);
    return { ...card, communities: sanitized, reviews, map_embed_url: mapEmbedUrl };
  } catch {
    const mapEmbedUrl = await mapEmbedPromise;
    return { ...card, communities: [], reviews: [], map_embed_url: mapEmbedUrl };
  }
}

export async function getPublicCardLookup(slug: string): Promise<PublicCardLookup> {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!error && data) {
      const typedCard = data as BusinessCard;
      if (isExpiredTimestamp(typedCard.expires_at)) {
        try {
          const admin = getSupabaseAdminClient();
          await admin
            .from('cards')
            .update({ status: 'deactivated', deactivated_at: new Date().toISOString() })
            .eq('id', typedCard.id);
        } catch {
          // Ignore if admin key not present
        }
        return { state: 'inactive', status: 'deactivated' };
      }

      try {
        const admin = getSupabaseAdminClient();
        const { data: ownerRow } = await admin
          .from('profiles')
          .select('is_blocked, subscription_status, subscription_expires_at')
          .eq('id', typedCard.user_id)
          .maybeSingle();
        const owner = ownerRow as {
          is_blocked?: boolean;
          subscription_status?: string;
          subscription_expires_at?: string | null;
        } | null;
        if (
          owner &&
          (owner.is_blocked ||
            owner.subscription_status === 'expired' ||
            isExpiredTimestamp(owner.subscription_expires_at))
        ) {
          await admin
            .from('cards')
            .update({ status: 'deactivated', deactivated_at: new Date().toISOString() })
            .eq('id', typedCard.id);
          return { state: 'inactive', status: 'deactivated' };
        }
      } catch {
        // Ignore if admin key or columns are not yet present
      }
      const cardWithCommunities = await attachPublicCommunities(supabase, typedCard);
      return { state: 'published', card: cardWithCommunities };
    }
  }

  // Distinguish between an existing inactive/draft card vs. a non-existent slug
  // without exposing any private card owner details.
  try {
    const admin = getSupabaseAdminClient();
    const { data: statusRow } = await admin
      .from('cards')
      .select('id, status, user_id')
      .eq('slug', slug)
      .maybeSingle();

    if (statusRow) {
      // If owner was blocked by Super Admin, treat card as inactive
      const { data: ownerRow } = await admin
        .from('profiles')
        .select('is_blocked, subscription_status, subscription_expires_at')
        .eq('id', statusRow.user_id)
        .maybeSingle();

      const owner = ownerRow as {
        is_blocked?: boolean;
        subscription_status?: string;
        subscription_expires_at?: string | null;
      } | null;

      if (
        owner &&
        (owner.is_blocked ||
          owner.subscription_status === 'expired' ||
          isExpiredTimestamp(owner.subscription_expires_at))
      ) {
        return { state: 'inactive', status: 'deactivated' };
      }

      if (statusRow.status === 'published') {
        const { data: fullCard } = await admin
          .from('cards')
          .select('*')
          .eq('id', statusRow.id)
          .maybeSingle();
        if (fullCard) {
          if (isExpiredTimestamp((fullCard as BusinessCard).expires_at)) {
            await admin
              .from('cards')
              .update({ status: 'deactivated', deactivated_at: new Date().toISOString() })
              .eq('id', statusRow.id);
            return { state: 'inactive', status: 'deactivated' };
          }
          const cardWithCommunities = await attachPublicCommunities(admin, fullCard as BusinessCard);
          return { state: 'published', card: cardWithCommunities };
        }
      }
      return {
        state: 'inactive',
        status: statusRow.status === 'draft' ? 'draft' : 'deactivated',
      };
    }
  } catch {
    // Service role key or new column not configured; fall back safely
  }

  return { state: 'not_found' };
}
