import type { CardLead, LeadStatus } from '@smartcard/shared';
import { getSupabaseClient } from '../lib/supabase';

export async function listMyLeads(ownerId: string): Promise<CardLead[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('card_leads')
    .select('*, card:cards(id, full_name, slug)')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as CardLead[];
}

export async function updateLeadStatus(
  leadId: string,
  status: LeadStatus
): Promise<CardLead> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('card_leads')
    .update({ status })
    .eq('id', leadId)
    .select('*, card:cards(id, full_name, slug)')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as CardLead;
}

export async function deleteLead(leadId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('card_leads').delete().eq('id', leadId);
  if (error) {
    throw new Error(error.message);
  }
}
