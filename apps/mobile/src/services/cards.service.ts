import {
  DEFAULT_VISIBLE_SECTIONS,
  buildPublicCardUrl,
  cardInputSchema,
  normalizeTemplateId,
  resolveCardGalleryUrls,
  resolveCardProducts,
  sanitizePublicCommunities,
  slugifyName,
  type BusinessCard,
  type CardFormValues,
  type CardStatus,
} from '@smartcard/shared';
import { File } from 'expo-file-system';
import * as LegacyFileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { ENV } from '../lib/env';
import { getSupabaseClient } from '../lib/supabase';

export function getCardPublicUrl(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return buildPublicCardUrl(ENV.publicWebUrl, slug);
}

async function resolveUniqueSlug(baseName: string, excludeCardId?: string): Promise<string> {
  const supabase = getSupabaseClient();
  const baseSlug = slugifyName(baseName);

  const { data: rpcSlug, error: rpcError } = await supabase.rpc('generate_unique_card_slug', {
    p_base_text: baseSlug,
    p_exclude_id: excludeCardId ?? null,
  });

  if (!rpcError && typeof rpcSlug === 'string' && rpcSlug.length > 0) {
    return rpcSlug;
  }

  let candidate = baseSlug;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const query = supabase.from('cards').select('id').eq('slug', candidate).limit(1);
    const { data, error } = excludeCardId ? await query.neq('id', excludeCardId) : await query;
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return candidate;
    candidate = `${baseSlug}-${attempt + 2}`;
  }

  return `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
}

function mapFormToDbPayload(values: CardFormValues) {
  const parsed = cardInputSchema.safeParse(values);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new Error(firstIssue?.message || 'Invalid card information');
  }

  const v = parsed.data;
  return {
    template_id: v.template_id,
    full_name: v.full_name,
    job_title: v.job_title,
    company: v.company || null,
    business_category: v.business_category || null,
    tagline: v.tagline || null,
    bio: v.bio || null,
    email: v.email || null,
    phone: v.phone || null,
    whatsapp: v.whatsapp || null,
    website: v.website || null,
    address: v.address || null,
    google_maps_url: v.google_maps_url || null,
    avatar_url: v.avatar_url || null,
    cover_url: v.cover_url || null,
    logo_url: v.logo_url || null,
    gallery_urls: v.gallery_urls,
    accent_color: v.accent_color,
    font_family: v.font_family,
    button_style: v.button_style,
    visible_sections: v.visible_sections,
    social_links: v.social_links,
    services: v.services,
    products: v.products,
  };
}

export function cardToFormValues(card: BusinessCard): CardFormValues {
  return {
    template_id: normalizeTemplateId(card.template_id),
    full_name: card.full_name,
    job_title: card.job_title,
    company: card.company || '',
    business_category: card.business_category || '',
    tagline: card.tagline || '',
    bio: card.bio || '',
    email: card.email || '',
    phone: card.phone || '',
    whatsapp: card.whatsapp || '',
    website: card.website || '',
    address: card.address || '',
    google_maps_url: card.google_maps_url || '',
    avatar_url: card.avatar_url || '',
    cover_url: card.cover_url || '',
    logo_url: card.logo_url || '',
    gallery_urls: resolveCardGalleryUrls(card),
    accent_color: card.accent_color || '#2563EB',
    font_family: card.font_family || 'sans',
    button_style: card.button_style || 'rounded',
    visible_sections: {
      ...DEFAULT_VISIBLE_SECTIONS,
      ...(card.visible_sections || {}),
    },
    social_links: card.social_links || {},
    services: card.services || [],
    products: resolveCardProducts(card),
    preferred_slug: card.slug || '',
  };
}

const sanitizeRemoteImageField = (val: string | null | undefined): string | null => {
  const trimmed = val?.trim() || '';
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Image upload did not complete. Please re-select the image before saving.');
  }
  return trimmed;
};

export async function updateCardWebsiteCustomization(params: {
  cardId: string;
  template_id: BusinessCard['template_id'];
  accent_color: string;
  font_family: BusinessCard['font_family'];
  button_style: BusinessCard['button_style'];
  visible_sections: BusinessCard['visible_sections'];
  services: string[];
  social_links: BusinessCard['social_links'];
  preferred_slug?: string;
  existingSlug?: string | null;
  avatar_url?: string | null;
  cover_url?: string | null;
  logo_url?: string | null;
}): Promise<BusinessCard> {
  const supabase = getSupabaseClient();
  let nextSlug = params.existingSlug || null;
  const requested = params.preferred_slug?.trim();
  if (requested && slugifyName(requested) !== params.existingSlug) {
    nextSlug = await resolveUniqueSlug(requested, params.cardId);
  }

  const { data, error } = await supabase
    .from('cards')
    .update({
      template_id: normalizeTemplateId(params.template_id),
      accent_color: params.accent_color,
      font_family: params.font_family,
      button_style: params.button_style,
      visible_sections: params.visible_sections,
      services: params.services,
      social_links: params.social_links,
      slug: nextSlug,
      avatar_url: sanitizeRemoteImageField(params.avatar_url),
      cover_url: sanitizeRemoteImageField(params.cover_url),
      logo_url: sanitizeRemoteImageField(params.logo_url),
    })
    .eq('id', params.cardId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as BusinessCard;
}

export async function updateCardTemplate(params: {
  cardId: string;
  template_id: BusinessCard['template_id'];
  accent_color?: string;
  font_family?: BusinessCard['font_family'];
  button_style?: BusinessCard['button_style'];
  visible_sections?: BusinessCard['visible_sections'];
}): Promise<BusinessCard> {
  const supabase = getSupabaseClient();
  const payload: Record<string, unknown> = {
    template_id: normalizeTemplateId(params.template_id),
  };
  if (params.accent_color) payload.accent_color = params.accent_color;
  if (params.font_family) payload.font_family = params.font_family;
  if (params.button_style) payload.button_style = params.button_style;
  if (params.visible_sections) payload.visible_sections = params.visible_sections;

  const { data, error } = await supabase
    .from('cards')
    .update(payload)
    .eq('id', params.cardId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as BusinessCard;
}

export async function listMyCards(userId: string): Promise<BusinessCard[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as BusinessCard[];
}

export async function getCardById(cardId: string): Promise<BusinessCard> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('id', cardId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  let communities: BusinessCard['communities'] = [];
  try {
    const { data: commRows } = await supabase
      .from('card_communities')
      .select('*')
      .eq('card_id', cardId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    communities = sanitizePublicCommunities(commRows);
  } catch {
    communities = [];
  }

  return { ...(data as BusinessCard), communities };
}

export async function createCard(params: {
  userId: string;
  values: CardFormValues;
  publishImmediately: boolean;
}): Promise<BusinessCard> {
  const supabase = getSupabaseClient();
  const payload = mapFormToDbPayload(params.values);

  const desiredSlugSource = params.values.preferred_slug?.trim() || payload.full_name;
  const slug = await resolveUniqueSlug(desiredSlugSource);

  const status: CardStatus = params.publishImmediately ? 'published' : 'draft';
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('cards')
    .insert({
      ...payload,
      user_id: params.userId,
      slug,
      status,
      published_at: params.publishImmediately ? now : null,
      deactivated_at: null,
    })
    .select('*')
    .single();

  if (error) {
    if (error.message.includes('gallery_urls') || error.message.includes('products')) {
      const { gallery_urls, products, ...legacyPayload } = payload;
      const { data: retryData, error: retryError } = await supabase
        .from('cards')
        .insert({
          ...legacyPayload,
          social_links: {
            ...(legacyPayload.social_links || {}),
            gallery_urls,
            products,
          },
          user_id: params.userId,
          slug,
          status,
          published_at: params.publishImmediately ? now : null,
          deactivated_at: null,
        })
        .select('*')
        .single();
      if (retryError) throw new Error(retryError.message);
      return retryData as BusinessCard;
    }
    throw new Error(error.message);
  }

  return data as BusinessCard;
}

export async function updateCard(params: {
  cardId: string;
  values: CardFormValues;
  existingSlug?: string | null;
}): Promise<BusinessCard> {
  const supabase = getSupabaseClient();
  const payload = mapFormToDbPayload(params.values);

  let nextSlug = params.existingSlug || null;
  const requestedSlug = params.values.preferred_slug?.trim();
  if (requestedSlug && slugifyName(requestedSlug) !== params.existingSlug) {
    nextSlug = await resolveUniqueSlug(requestedSlug, params.cardId);
  } else if (!nextSlug) {
    nextSlug = await resolveUniqueSlug(payload.full_name, params.cardId);
  }

  const { data, error } = await supabase
    .from('cards')
    .update({
      ...payload,
      slug: nextSlug,
    })
    .eq('id', params.cardId)
    .select('*')
    .single();

  if (error) {
    if (error.message.includes('gallery_urls') || error.message.includes('products')) {
      const { gallery_urls, products, ...legacyPayload } = payload;
      const { data: retryData, error: retryError } = await supabase
        .from('cards')
        .update({
          ...legacyPayload,
          social_links: {
            ...(legacyPayload.social_links || {}),
            gallery_urls,
            products,
          },
          slug: nextSlug,
        })
        .eq('id', params.cardId)
        .select('*')
        .single();
      if (retryError) throw new Error(retryError.message);
      return retryData as BusinessCard;
    }
    throw new Error(error.message);
  }

  return data as BusinessCard;
}

export async function publishCard(card: BusinessCard): Promise<BusinessCard> {
  // 1. Validate card information before publishing
  mapFormToDbPayload(cardToFormValues(card));

  const supabase = getSupabaseClient();
  // 2-4. Ensure globally unique slug (reuse current if still unique, or generate alternative)
  const slug = await resolveUniqueSlug(card.slug || card.full_name, card.id);
  const now = new Date().toISOString();

  // 5-6. Save and set status to published in Supabase
  const { data, error } = await supabase
    .from('cards')
    .update({
      status: 'published',
      slug,
      published_at: card.published_at || now,
      deactivated_at: null,
    })
    .eq('id', card.id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as BusinessCard;
}

export async function deactivateCard(cardId: string): Promise<BusinessCard> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('cards')
    .update({
      status: 'deactivated',
      deactivated_at: new Date().toISOString(),
    })
    .eq('id', cardId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as BusinessCard;
}

export async function deleteCard(cardId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('cards').delete().eq('id', cardId);
  if (error) {
    throw new Error(error.message);
  }
}

const MAX_CARD_IMAGE_BYTES = 5 * 1024 * 1024;

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_LOOKUP = new Int16Array(256).fill(-1);
for (let i = 0; i < BASE64_ALPHABET.length; i += 1) {
  BASE64_LOOKUP[BASE64_ALPHABET.charCodeAt(i)] = i;
}

/**
 * Pure-JS base64 decoder so image uploads never depend on `globalThis.atob`,
 * which is absent in some React Native / Hermes runtimes.
 */
export function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const normalized = base64
    .replace(/^data:[^;]+;base64,/i, '')
    .replace(/[\r\n\s]/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  if (!normalized) return new Uint8Array(0);

  const remainder = normalized.length % 4;
  if (remainder === 1) {
    throw new Error('Selected image data is corrupted (invalid base64 length).');
  }
  const padded =
    remainder === 0 ? normalized : normalized + '='.repeat(4 - remainder);

  const len = padded.length;
  const padding = padded.endsWith('==') ? 2 : padded.endsWith('=') ? 1 : 0;
  const byteLength = (len * 3) / 4 - padding;
  if (byteLength <= 0) return new Uint8Array(0);

  const bytes = new Uint8Array(byteLength);
  let out = 0;

  for (let i = 0; i < len; i += 4) {
    const c1 = BASE64_LOOKUP[padded.charCodeAt(i) & 0xff] ?? -1;
    const c2 = BASE64_LOOKUP[padded.charCodeAt(i + 1) & 0xff] ?? -1;
    const eq3 = padded.charCodeAt(i + 2) === 61;
    const eq4 = padded.charCodeAt(i + 3) === 61;
    const c3 = eq3 ? 0 : (BASE64_LOOKUP[padded.charCodeAt(i + 2) & 0xff] ?? -1);
    const c4 = eq4 ? 0 : (BASE64_LOOKUP[padded.charCodeAt(i + 3) & 0xff] ?? -1);

    if (c1 < 0 || c2 < 0 || c3 < 0 || c4 < 0) {
      throw new Error('Selected image data contains invalid base64 characters.');
    }

    const chunk = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (out < byteLength) bytes[out++] = (chunk >> 16) & 0xff;
    if (out < byteLength && !eq3) bytes[out++] = (chunk >> 8) & 0xff;
    if (out < byteLength && !eq4) bytes[out++] = chunk & 0xff;
  }

  return bytes;
}

export function detectImageFormat(
  bytes: Uint8Array
): {
  mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/heic' | 'image/heif';
  ext: string;
} | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  // ISO BMFF / Apple HEIC & HEIF (ftypheic, ftypheix, ftyphevc, ftypmif1, ftypmsf1)
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === 'heic' || brand === 'heix' || brand === 'hevc' || brand === 'hevx') {
      return { mime: 'image/heic', ext: 'heic' };
    }
    if (brand === 'mif1' || brand === 'msf1') {
      return { mime: 'image/heif', ext: 'heif' };
    }
  }
  return null;
}

function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function readLocalImageBytes(params: {
  localUri: string;
  base64?: string | null;
}): Promise<Uint8Array> {
  if (params.base64) {
    const decoded = decodeBase64ToUint8Array(params.base64);
    if (decoded.byteLength > 0) return decoded;
  }

  if (params.localUri.startsWith('data:')) {
    return decodeBase64ToUint8Array(params.localUri);
  }

  if (Platform.OS !== 'web') {
    try {
      const localFile = new File(params.localUri);
      const nativeBytes = await localFile.bytes();
      if (nativeBytes && nativeBytes.byteLength > 0) {
        return nativeBytes;
      }
    } catch {
      // Fallback to legacy FileSystem reader (handles additional content:// or cache URIs)
    }

    try {
      const base64String = await LegacyFileSystem.readAsStringAsync(params.localUri, {
        encoding: LegacyFileSystem.EncodingType.Base64,
      });
      const legacyBytes = decodeBase64ToUint8Array(base64String);
      if (legacyBytes.byteLength > 0) {
        return legacyBytes;
      }
    } catch {
      // Fall through to checked fetch below
    }
  }

  const response = await fetch(params.localUri);
  if (!response.ok) {
    throw new Error(`Selected image file could not be read (HTTP ${response.status}).`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

export async function uploadCardImage(params: {
  userId: string;
  localUri: string;
  kind: 'avatar' | 'cover' | 'logo' | 'gallery' | 'community' | 'product' | 'payment';
  mimeType?: string;
  base64?: string | null;
}): Promise<string> {
  const supabase = getSupabaseClient();
  const bytes = await readLocalImageBytes(params);

  if (!bytes || bytes.byteLength === 0) {
    throw new Error('Selected image could not be read (0 bytes). Please pick another image.');
  }

  if (bytes.byteLength > MAX_CARD_IMAGE_BYTES) {
    throw new Error('Image must be 5 MB or smaller. Please pick a smaller image.');
  }

  // Reject error text/HTML bodies (such as Android OkHttp 404 "File not found")
  const detected = detectImageFormat(bytes);
  if (!detected) {
    throw new Error(
      'Selected file could not be decoded as a JPEG, PNG, GIF, or WebP image. Please pick another photo.'
    );
  }

  const uniqueSuffix = Math.random().toString(36).slice(2, 6);
  const filePath = `${params.userId}/${params.kind}-${Date.now()}-${uniqueSuffix}.${detected.ext}`;
  const uploadBody = toExactArrayBuffer(bytes);

  const { error: uploadError } = await supabase.storage
    .from('card-media')
    .upload(filePath, uploadBody, {
      contentType: detected.mime,
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('card-media').getPublicUrl(filePath);
  return data.publicUrl;
}
