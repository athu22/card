import { buildPublicCardUrl, type BusinessCard, type CardStatus } from '@smartcard/shared';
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
      try {
        const admin = getSupabaseAdminClient();
        const { data: ownerRow } = await admin
          .from('profiles')
          .select('is_blocked')
          .eq('id', (data as BusinessCard).user_id)
          .maybeSingle();
        if (ownerRow && (ownerRow as { is_blocked?: boolean }).is_blocked) {
          return { state: 'inactive', status: 'deactivated' };
        }
      } catch {
        // Ignore if admin key or is_blocked column is not yet present
      }
      return { state: 'published', card: data as BusinessCard };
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
        .select('is_blocked')
        .eq('id', statusRow.user_id)
        .maybeSingle();

      if (ownerRow && (ownerRow as { is_blocked?: boolean }).is_blocked) {
        return { state: 'inactive', status: 'deactivated' };
      }

      if (statusRow.status === 'published') {
        const { data: fullCard } = await admin
          .from('cards')
          .select('*')
          .eq('id', statusRow.id)
          .maybeSingle();
        if (fullCard) {
          return { state: 'published', card: fullCard as BusinessCard };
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
