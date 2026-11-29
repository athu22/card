-- SmartCard Pro: Complete Production Schema, RLS, RPCs, and Storage Policies
-- Run in Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text not null default '',
  add column if not exists full_name text,
  add column if not exists avatar_url text,
  add column if not exists role text not null default 'customer',
  add column if not exists plan text not null default 'free',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

-- Helper to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Updated-at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Prevent non-admin authenticated users from escalating their own role
-- (Allows privileged SQL Editor / service_role sessions where auth.uid() is null)
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only admins may change user roles';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_profile_role on public.profiles;
create trigger enforce_profile_role
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Auto-create profile when a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles RLS
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- ============================================================================
-- 2. DIGITAL BUSINESS CARDS
-- ============================================================================
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique,
  status text not null default 'draft' check (status in ('draft', 'published', 'deactivated')),
  template_id text not null default 'classic-professional' check (
    template_id in (
      'classic-professional',
      'premium-business',
      'corporate',
      'creative-portfolio',
      'real-estate',
      'healthcare',
      'restaurant',
      'freelancer',
      'minimalist-executive',
      'dark-luxury',
      'creative-studio',
      'tech-startup',
      'modern-classic'
    )
  ),

  -- Identity
  full_name text not null,
  job_title text not null,
  company text,
  business_category text,
  tagline text,
  bio text,

  -- Contact
  email text,
  phone text,
  whatsapp text,
  website text,
  address text,
  google_maps_url text,

  -- Media
  avatar_url text,
  cover_url text,
  logo_url text,

  -- Customization
  accent_color text not null default '#2563EB',
  font_family text not null default 'sans' check (font_family in ('sans', 'serif', 'mono', 'display')),
  button_style text not null default 'rounded' check (button_style in ('rounded', 'pill', 'sharp', 'outline')),
  visible_sections jsonb not null default '{"about":true,"contact":true,"services":true,"social":true,"map":true,"inquiry":true}'::jsonb,
  social_links jsonb not null default '{}'::jsonb,
  services text[] not null default '{}',

  -- Analytics & Admin
  views_count integer not null default 0,
  whatsapp_clicks_count integer not null default 0,
  is_featured boolean not null default false,
  published_at timestamptz,
  deactivated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cards_slug on public.cards(slug);
create index if not exists idx_cards_user_id on public.cards(user_id);
create index if not exists idx_cards_status on public.cards(status);

alter table public.cards
  add column if not exists business_category text,
  add column if not exists google_maps_url text,
  add column if not exists font_family text not null default 'sans',
  add column if not exists button_style text not null default 'rounded',
  add column if not exists visible_sections jsonb not null default '{"about":true,"contact":true,"services":true,"social":true,"map":true,"inquiry":true}'::jsonb;

-- Update template_id check constraint cleanly for existing tables
alter table public.cards drop constraint if exists cards_template_id_check;
alter table public.cards
  add constraint cards_template_id_check check (
    template_id in (
      'classic-professional',
      'premium-business',
      'corporate',
      'creative-portfolio',
      'real-estate',
      'healthcare',
      'restaurant',
      'freelancer',
      'minimalist-executive',
      'dark-luxury',
      'creative-studio',
      'tech-startup',
      'modern-classic'
    )
  );

alter table public.cards enable row level security;

drop trigger if exists set_cards_updated_at on public.cards;
create trigger set_cards_updated_at
  before update on public.cards
  for each row execute function public.handle_updated_at();

-- Cards RLS Policies
drop policy if exists "Public can view published cards" on public.cards;
create policy "Public can view published cards"
  on public.cards for select
  using (status = 'published');

drop policy if exists "Owners and admins can view all own or managed cards" on public.cards;
create policy "Owners and admins can view all own or managed cards"
  on public.cards for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Authenticated users can create own cards" on public.cards;
create policy "Authenticated users can create own cards"
  on public.cards for insert
  with check (auth.uid() = user_id);

drop policy if exists "Owners and admins can update cards" on public.cards;
create policy "Owners and admins can update cards"
  on public.cards for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Owners and admins can delete cards" on public.cards;
create policy "Owners and admins can delete cards"
  on public.cards for delete
  using (auth.uid() = user_id or public.is_admin());

-- ============================================================================
-- 3. UNIQUE SLUG GENERATOR RPC (Checks across ALL cards globally)
-- ============================================================================
create or replace function public.generate_unique_card_slug(
  p_base_text text,
  p_exclude_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_base text;
  v_candidate text;
  v_counter integer := 1;
  v_exists boolean;
begin
  v_clean_base := lower(regexp_replace(coalesce(trim(p_base_text), ''), '[^a-zA-Z0-9]+', '-', 'g'));
  v_clean_base := regexp_replace(v_clean_base, '^-+|-+$', '', 'g');
  v_clean_base := left(v_clean_base, 60);

  if v_clean_base = '' then
    v_clean_base := 'card';
  end if;

  v_candidate := v_clean_base;

  loop
    select exists(
      select 1
      from public.cards c
      where c.slug = v_candidate
        and (p_exclude_id is null or c.id <> p_exclude_id)
    ) into v_exists;

    exit when not v_exists;

    v_counter := v_counter + 1;
    v_candidate := v_clean_base || '-' || v_counter::text;

    if v_counter > 500 then
      v_candidate := v_clean_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
      exit;
    end if;
  end loop;

  return v_candidate;
end;
$$;

grant execute on function public.generate_unique_card_slug(text, uuid) to authenticated, service_role;

-- ============================================================================
-- 4. CARD ANALYTICS & TRACKING RPC
-- ============================================================================
create table if not exists public.card_analytics (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  event_type text not null check (
    event_type in ('view', 'whatsapp_click', 'save_contact', 'link_click', 'qr_scan')
  ),
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_card_analytics_card_id on public.card_analytics(card_id);
create index if not exists idx_card_analytics_created_at on public.card_analytics(created_at desc);

alter table public.card_analytics enable row level security;

drop policy if exists "Owners and admins can view card analytics" on public.card_analytics;
create policy "Owners and admins can view card analytics"
  on public.card_analytics for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.cards c
      where c.id = card_analytics.card_id
        and c.user_id = auth.uid()
    )
  );

create or replace function public.track_card_event(
  p_slug text,
  p_event_type text,
  p_referrer text default null,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card_id uuid;
begin
  if p_event_type not in ('view', 'whatsapp_click', 'save_contact', 'link_click', 'qr_scan') then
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

  insert into public.card_analytics (card_id, event_type, referrer, user_agent)
  values (v_card_id, p_event_type, left(p_referrer, 500), left(p_user_agent, 500));

  if p_event_type = 'view' then
    update public.cards
    set views_count = views_count + 1
    where id = v_card_id;
  elsif p_event_type = 'whatsapp_click' then
    update public.cards
    set whatsapp_clicks_count = whatsapp_clicks_count + 1
    where id = v_card_id;
  end if;
end;
$$;

grant execute on function public.track_card_event(text, text, text, text) to anon, authenticated, service_role;

-- ============================================================================
-- 5. CARD LEADS & INQUIRIES
-- ============================================================================
create table if not exists public.card_leads (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  visitor_name text not null,
  visitor_email text,
  visitor_phone text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'converted')),
  created_at timestamptz not null default now()
);

create index if not exists idx_card_leads_owner_id on public.card_leads(owner_id);
create index if not exists idx_card_leads_card_id on public.card_leads(card_id);
create index if not exists idx_card_leads_created_at on public.card_leads(created_at desc);

alter table public.card_leads enable row level security;

drop policy if exists "Owners and admins can view own leads" on public.card_leads;
create policy "Owners and admins can view own leads"
  on public.card_leads for select
  using (auth.uid() = owner_id or public.is_admin());

drop policy if exists "Owners and admins can update own leads" on public.card_leads;
create policy "Owners and admins can update own leads"
  on public.card_leads for update
  using (auth.uid() = owner_id or public.is_admin())
  with check (auth.uid() = owner_id or public.is_admin());

drop policy if exists "Owners and admins can delete own leads" on public.card_leads;
create policy "Owners and admins can delete own leads"
  on public.card_leads for delete
  using (auth.uid() = owner_id or public.is_admin());

create or replace function public.submit_card_lead(
  p_slug text,
  p_visitor_name text,
  p_visitor_email text default null,
  p_visitor_phone text default null,
  p_message text default null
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
begin
  select id, user_id into v_card_id, v_owner_id
  from public.cards
  where slug = p_slug
    and status = 'published'
  limit 1;

  if v_card_id is null then
    raise exception 'Published card not found';
  end if;

  insert into public.card_leads (card_id, owner_id, visitor_name, visitor_email, visitor_phone, message)
  values (
    v_card_id,
    v_owner_id,
    trim(p_visitor_name),
    nullif(trim(coalesce(p_visitor_email, '')), ''),
    nullif(trim(coalesce(p_visitor_phone, '')), ''),
    nullif(trim(coalesce(p_message, '')), '')
  )
  returning id into v_lead_id;

  return v_lead_id;
end;
$$;

grant execute on function public.submit_card_lead(text, text, text, text, text) to anon, authenticated, service_role;

-- ============================================================================
-- 6. EXPLICIT SCHEMA & TABLE GRANTS
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;

grant all privileges on table public.profiles to service_role;
grant all privileges on table public.cards to service_role;
grant all privileges on table public.card_analytics to service_role;
grant all privileges on table public.card_leads to service_role;

grant select, update on table public.profiles to authenticated;
grant select on table public.cards to anon;
grant select, insert, update, delete on table public.cards to authenticated;
grant select on table public.card_analytics to authenticated;
grant select, update, delete on table public.card_leads to authenticated;

-- ============================================================================
-- 5. SUPABASE STORAGE BUCKET & POLICIES (card-media)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-media',
  'card-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880;

drop policy if exists "Public read access for card media" on storage.objects;
create policy "Public read access for card media"
  on storage.objects for select
  using (bucket_id = 'card-media');

drop policy if exists "Users can upload media to own folder" on storage.objects;
create policy "Users can upload media to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own media" on storage.objects;
create policy "Users can update own media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own media" on storage.objects;
create policy "Users can delete own media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Refresh PostgREST schema cache so newly added columns & RPCs are immediately visible
notify pgrst, 'reload schema';
