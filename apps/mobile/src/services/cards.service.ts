import {
  DEFAULT_VISIBLE_SECTIONS,
  buildPublicCardUrl,
  cardInputSchema,
  normalizeTemplateId,
  slugifyName,
  type BusinessCard,
  type CardFormValues,
  type CardStatus,
} from '@smartcard/shared';
import { File } from 'expo-file-system';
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
    accent_color: v.accent_color,
    font_family: v.font_family,
    button_style: v.button_style,
    visible_sections: v.visible_sections,
    social_links: v.social_links,
    services: v.services,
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
    accent_color: card.accent_color || '#2563EB',
    font_family: card.font_family || 'sans',
    button_style: card.button_style || 'rounded',
    visible_sections: {
      ...DEFAULT_VISIBLE_SECTIONS,
      ...(card.visible_sections || {}),
    },
    social_links: card.social_links || {},
    services: card.services || [],
    preferred_slug: card.slug || '',
  };
}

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
      avatar_url: params.avatar_url || null,
      cover_url: params.cover_url || null,
      logo_url: params.logo_url || null,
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
  return data as BusinessCard;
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

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  const binary = globalThis.atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function uploadCardImage(params: {
  userId: string;
  localUri: string;
  kind: 'avatar' | 'cover' | 'logo';
  mimeType?: string;
  base64?: string | null;
}): Promise<string> {
  const supabase = getSupabaseClient();

  let fileBytes: Uint8Array | ArrayBuffer;
  if (params.base64 && typeof globalThis.atob === 'function') {
    fileBytes = decodeBase64ToUint8Array(params.base64);
  } else if (Platform.OS !== 'web') {
    const localFile = new File(params.localUri);
    fileBytes = await localFile.arrayBuffer();
  } else {
    const response = await fetch(params.localUri);
    fileBytes = await response.arrayBuffer();
  }

  if (!fileBytes || fileBytes.byteLength === 0) {
    throw new Error('Selected image could not be read (0 bytes). Please pick another image.');
  }

  const normalizedMime =
    params.mimeType && params.mimeType.startsWith('image/')
      ? params.mimeType
      : 'image/jpeg';
  const rawExt = normalizedMime.split('/')[1] || 'jpg';
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const filePath = `${params.userId}/${params.kind}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('card-media')
    .upload(filePath, fileBytes, {
      contentType: normalizedMime,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('card-media').getPublicUrl(filePath);
  return data.publicUrl;
}
