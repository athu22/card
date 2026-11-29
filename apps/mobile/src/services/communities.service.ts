import {
  communityMembershipInputSchema,
  type CommunityLayoutOption,
  type CommunityMembership,
  type ValidatedCommunityMembershipInput,
  type VisibleSections,
} from '@smartcard/shared';
import { getSupabaseClient } from '../lib/supabase';
import { uploadCardImage } from './cards.service';

export async function listCardCommunities(
  cardId: string
): Promise<CommunityMembership[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('card_communities')
    .select('*')
    .eq('card_id', cardId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as CommunityMembership[];
}

export async function createCommunityMembership(params: {
  cardId: string;
  userId: string;
  input: Partial<ValidatedCommunityMembershipInput> & { name: string };
}): Promise<CommunityMembership> {
  const parsed = communityMembershipInputSchema.safeParse(params.input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid membership details');
  }
  const v = parsed.data;
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('card_communities')
    .insert({
      card_id: params.cardId,
      user_id: params.userId,
      name: v.name,
      short_code: v.short_code || null,
      logo_url: v.logo_url || null,
      chapter_name: v.chapter_name || null,
      member_name: v.member_name || null,
      membership_id: v.membership_id || null,
      show_membership_id: v.show_membership_id,
      designation: v.designation || null,
      start_year: v.start_year ?? null,
      description: v.description || null,
      website_url: v.website_url || null,
      is_visible: v.is_visible,
      sort_order: v.sort_order,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as CommunityMembership;
}

export async function updateCommunityMembership(
  membershipId: string,
  patch: Partial<ValidatedCommunityMembershipInput>
): Promise<CommunityMembership> {
  const parsed = communityMembershipInputSchema.partial().safeParse(patch);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid membership details');
  }
  const v = parsed.data;
  const updateData: Record<string, unknown> = { ...v };
  for (const key of [
    'short_code',
    'logo_url',
    'chapter_name',
    'member_name',
    'membership_id',
    'designation',
    'description',
    'website_url',
  ] as const) {
    if (updateData[key] === '') {
      updateData[key] = null;
    }
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('card_communities')
    .update(updateData)
    .eq('id', membershipId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as CommunityMembership;
}

export async function deleteCommunityMembership(membershipId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('card_communities')
    .delete()
    .eq('id', membershipId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function reorderCommunityMemberships(
  cardId: string,
  orderedIds: string[]
): Promise<void> {
  const supabase = getSupabaseClient();
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from('card_communities')
        .update({ sort_order: index })
        .eq('id', id)
        .eq('card_id', cardId)
    )
  );
}

export async function updateCommunitySectionSettings(params: {
  cardId: string;
  communities_title: string;
  communities_layout: CommunityLayoutOption;
  visible_sections: VisibleSections;
  status?: 'draft';
}): Promise<void> {
  const supabase = getSupabaseClient();
  const payload: Record<string, unknown> = {
    communities_title: params.communities_title.trim() || 'Communities & Associations',
    communities_layout: params.communities_layout,
    visible_sections: params.visible_sections,
  };
  if (params.status === 'draft') {
    payload.status = 'draft';
  }
  const { error } = await supabase
    .from('cards')
    .update(payload)
    .eq('id', params.cardId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function uploadCommunityLogo(params: {
  userId: string;
  localUri: string;
  mimeType?: string;
  base64?: string | null;
}): Promise<string> {
  return uploadCardImage({
    ...params,
    kind: 'community',
  });
}

export async function listUploadedMediaLogos(
  userId: string
): Promise<Array<{ name: string; url: string }>> {
  const supabase = getSupabaseClient();
  const { data: files, error } = await supabase.storage
    .from('card-media')
    .list(userId, {
      limit: 30,
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error || !files) return [];

  return files
    .filter((f) => f.name && /\.(jpg|jpeg|png|webp|gif)$/i.test(f.name))
    .map((f) => {
      const { data } = supabase.storage
        .from('card-media')
        .getPublicUrl(`${userId}/${f.name}`);
      return { name: f.name, url: data.publicUrl };
    });
}
