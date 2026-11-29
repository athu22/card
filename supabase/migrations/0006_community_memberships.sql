-- Community & Association Memberships feature
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

-- 1. Card-level community section customization
alter table public.cards
  add column if not exists communities_title text not null default 'Communities & Associations',
  add column if not exists communities_layout text not null default 'grid';

alter table public.cards drop constraint if exists cards_communities_layout_check;
alter table public.cards
  add constraint cards_communities_layout_check
  check (communities_layout in ('grid', 'scroll'));

-- 2. Communities & Associations table
create table if not exists public.card_communities (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,

  name text not null,
  short_code text,
  logo_url text,
  chapter_name text,
  member_name text,
  membership_id text,
  show_membership_id boolean not null default false,
  designation text,
  start_year integer,
  description text,
  website_url text,

  is_visible boolean not null default true,
  sort_order integer not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint card_communities_start_year_check
    check (start_year is null or (start_year >= 1900 and start_year <= 2100))
);

create index if not exists idx_card_communities_card_sort
  on public.card_communities (card_id, sort_order, created_at);

create index if not exists idx_card_communities_user_id
  on public.card_communities (user_id);

drop trigger if exists set_card_communities_updated_at on public.card_communities;
create trigger set_card_communities_updated_at
  before update on public.card_communities
  for each row execute function public.handle_updated_at();

-- 3. Row-Level Security
alter table public.card_communities enable row level security;

drop policy if exists "Card owners can manage own communities" on public.card_communities;
create policy "Card owners can manage own communities"
  on public.card_communities
  for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.cards c
      where c.id = card_id and c.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.cards c
      where c.id = card_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can manage all communities" on public.card_communities;
create policy "Admins can manage all communities"
  on public.card_communities
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can view visible communities of published cards" on public.card_communities;
create policy "Public can view visible communities of published cards"
  on public.card_communities
  for select
  using (
    is_visible = true
    and exists (
      select 1 from public.cards c
      where c.id = card_id and c.status = 'published'
    )
  );

-- 4. Table-level privileges for PostgREST / Supabase API roles
grant select on table public.card_communities to anon;
grant select, insert, update, delete on table public.card_communities to authenticated;
grant all on table public.card_communities to service_role;

notify pgrst, 'reload schema';
