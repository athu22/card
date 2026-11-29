-- P1 Leads Management: Enhanced Enquiries, WhatsApp Catalogue, & Analytics
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

-- ============================================================================
-- 1. CARDS: Configurable enquiry success message
-- ============================================================================
alter table public.cards
  add column if not exists enquiry_success_message text;

-- ============================================================================
-- 2. CARD LEADS: Company, Enquiry Type, Internal Notes, Lost status, Updated At
-- ============================================================================
alter table public.card_leads
  add column if not exists company_name text,
  add column if not exists enquiry_type text,
  add column if not exists internal_notes text,
  add column if not exists source text not null default 'public_card',
  add column if not exists updated_at timestamptz not null default now();

alter table public.card_leads drop constraint if exists card_leads_status_check;
alter table public.card_leads
  add constraint card_leads_status_check
  check (status in ('new', 'contacted', 'converted', 'lost'));

create index if not exists idx_card_leads_status on public.card_leads(status);
create index if not exists idx_card_leads_owner_created on public.card_leads(owner_id, created_at desc);

drop trigger if exists set_card_leads_updated_at on public.card_leads;
create trigger set_card_leads_updated_at
  before update on public.card_leads
  for each row execute function public.handle_updated_at();

-- Update submit_card_lead RPC with new fields & duplicate submission guard
create or replace function public.submit_card_lead(
  p_slug text,
  p_visitor_name text,
  p_visitor_email text default null,
  p_visitor_phone text default null,
  p_message text default null,
  p_company_name text default null,
  p_enquiry_type text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card_id uuid;
  v_owner_id uuid;
  v_lead_id uuid;
  v_clean_phone text;
  v_recent_exists boolean;
begin
  select id, user_id into v_card_id, v_owner_id
  from public.cards
  where slug = p_slug
    and status = 'published'
  limit 1;

  if v_card_id is null then
    raise exception 'Published card not found';
  end if;

  v_clean_phone := nullif(trim(coalesce(p_visitor_phone, '')), '');

  -- Basic duplicate submission protection within 60 seconds
  if v_clean_phone is not null then
    select exists(
      select 1
      from public.card_leads
      where card_id = v_card_id
        and visitor_phone = v_clean_phone
        and created_at > now() - interval '60 seconds'
    ) into v_recent_exists;

    if v_recent_exists then
      raise exception 'Your enquiry was already submitted. Please wait a moment before submitting again.';
    end if;
  end if;

  insert into public.card_leads (
    card_id,
    owner_id,
    visitor_name,
    visitor_email,
    visitor_phone,
    company_name,
    enquiry_type,
    message
  )
  values (
    v_card_id,
    v_owner_id,
    trim(p_visitor_name),
    nullif(trim(coalesce(p_visitor_email, '')), ''),
    v_clean_phone,
    nullif(trim(coalesce(p_company_name, '')), ''),
    nullif(trim(coalesce(p_enquiry_type, '')), ''),
    nullif(trim(coalesce(p_message, '')), '')
  )
  returning id into v_lead_id;

  return v_lead_id;
end;
$$;

grant execute on function public.submit_card_lead(text, text, text, text, text, text, text)
  to anon, authenticated, service_role;

-- ============================================================================
-- 3. WHATSAPP CATALOGUE ITEMS
-- ============================================================================
create table if not exists public.card_catalogue_items (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  price numeric(12, 2),
  offer_price numeric(12, 2),
  currency text not null default 'INR',
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  clicks_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_catalogue_card_id on public.card_catalogue_items(card_id);
create index if not exists idx_catalogue_user_id on public.card_catalogue_items(user_id);
create index if not exists idx_catalogue_card_order on public.card_catalogue_items(card_id, sort_order asc);

alter table public.card_catalogue_items enable row level security;

drop trigger if exists set_card_catalogue_items_updated_at on public.card_catalogue_items;
create trigger set_card_catalogue_items_updated_at
  before update on public.card_catalogue_items
  for each row execute function public.handle_updated_at();

-- Public can view enabled catalogue items for published cards
drop policy if exists "Public can view enabled catalogue items for published cards" on public.card_catalogue_items;
create policy "Public can view enabled catalogue items for published cards"
  on public.card_catalogue_items for select
  using (
    is_enabled = true
    and exists (
      select 1
      from public.cards c
      where c.id = card_catalogue_items.card_id
        and c.status = 'published'
    )
  );

-- Owners and admins can view all own or managed catalogue items
drop policy if exists "Owners and admins can view catalogue items" on public.card_catalogue_items;
create policy "Owners and admins can view catalogue items"
  on public.card_catalogue_items for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Owners can insert own catalogue items" on public.card_catalogue_items;
create policy "Owners can insert own catalogue items"
  on public.card_catalogue_items for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.cards c
      where c.id = card_catalogue_items.card_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "Owners and admins can update catalogue items" on public.card_catalogue_items;
create policy "Owners and admins can update catalogue items"
  on public.card_catalogue_items for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Owners and admins can delete catalogue items" on public.card_catalogue_items;
create policy "Owners and admins can delete catalogue items"
  on public.card_catalogue_items for delete
  using (auth.uid() = user_id or public.is_admin());

grant select on table public.card_catalogue_items to anon;
grant select, insert, update, delete on table public.card_catalogue_items to authenticated;
grant all privileges on table public.card_catalogue_items to service_role;

-- ============================================================================
-- 4. CARD ANALYTICS: Support call_click & catalogue_click + metadata
-- ============================================================================
alter table public.card_analytics
  add column if not exists metadata jsonb;

alter table public.card_analytics drop constraint if exists card_analytics_event_type_check;
alter table public.card_analytics
  add constraint card_analytics_event_type_check
  check (
    event_type in (
      'view',
      'whatsapp_click',
      'call_click',
      'save_contact',
      'catalogue_click',
      'link_click',
      'qr_scan'
    )
  );

create index if not exists idx_card_analytics_event_type on public.card_analytics(card_id, event_type, created_at desc);

create or replace function public.track_card_event(
  p_slug text,
  p_event_type text,
  p_referrer text default null,
  p_user_agent text default null,
  p_metadata jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card_id uuid;
  v_item_id uuid;
begin
  if p_event_type not in (
    'view',
    'whatsapp_click',
    'call_click',
    'save_contact',
    'catalogue_click',
    'link_click',
    'qr_scan'
  ) then
    return;
  end if;

  select id into v_card_id
  from public.cards
  where slug = p_slug
    and status = 'published'
  limit 1;

  if v_card_id is null then
    return;
  end if;

  insert into public.card_analytics (card_id, event_type, referrer, user_agent, metadata)
  values (v_card_id, p_event_type, left(p_referrer, 500), left(p_user_agent, 500), p_metadata);

  if p_event_type = 'view' then
    update public.cards
    set views_count = views_count + 1
    where id = v_card_id;
  elsif p_event_type = 'whatsapp_click' then
    update public.cards
    set whatsapp_clicks_count = whatsapp_clicks_count + 1
    where id = v_card_id;
  elsif p_event_type = 'catalogue_click' and p_metadata ? 'catalogue_item_id' then
    begin
      v_item_id := (p_metadata ->> 'catalogue_item_id')::uuid;
      update public.card_catalogue_items
      set clicks_count = clicks_count + 1
      where id = v_item_id
        and card_id = v_card_id;
    exception when others then
      null;
    end;
  end if;
end;
$$;

grant execute on function public.track_card_event(text, text, text, text, jsonb)
  to anon, authenticated, service_role;

notify pgrst, 'reload schema';
