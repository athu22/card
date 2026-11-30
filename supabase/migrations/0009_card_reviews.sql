-- Public Customer Reviews / Feedback for digital business cards
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

create table if not exists public.card_reviews (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_card_reviews_card_created
  on public.card_reviews (card_id, created_at desc);

create index if not exists idx_card_reviews_owner_id
  on public.card_reviews (owner_id);

alter table public.card_reviews enable row level security;

drop policy if exists "Public can view visible reviews of published cards" on public.card_reviews;
create policy "Public can view visible reviews of published cards"
  on public.card_reviews
  for select
  using (
    is_visible = true
    and exists (
      select 1 from public.cards c
      where c.id = card_id and c.status = 'published'
    )
  );

drop policy if exists "Card owners can manage own reviews" on public.card_reviews;
create policy "Card owners can manage own reviews"
  on public.card_reviews
  for all
  using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.cards c
      where c.id = card_id and c.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.cards c
      where c.id = card_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can manage all reviews" on public.card_reviews;
create policy "Admins can manage all reviews"
  on public.card_reviews
  for all
  using (public.is_admin())
  with check (public.is_admin());

grant select on table public.card_reviews to anon;
grant select, insert, update, delete on table public.card_reviews to authenticated;
grant all on table public.card_reviews to service_role;

create or replace function public.submit_card_review(
  p_slug text,
  p_reviewer_name text,
  p_rating integer,
  p_comment text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card_id uuid;
  v_owner_id uuid;
  v_review_id uuid;
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5';
  end if;

  if length(trim(coalesce(p_reviewer_name, ''))) < 2 then
    raise exception 'Name is required (min 2 characters)';
  end if;

  if length(trim(coalesce(p_comment, ''))) < 3 then
    raise exception 'Please write your feedback (min 3 characters)';
  end if;

  select id, user_id into v_card_id, v_owner_id
  from public.cards
  where slug = p_slug
    and status = 'published'
  limit 1;

  if v_card_id is null then
    raise exception 'Published card not found';
  end if;

  insert into public.card_reviews (
    card_id,
    owner_id,
    reviewer_name,
    rating,
    comment,
    is_visible
  )
  values (
    v_card_id,
    v_owner_id,
    trim(p_reviewer_name),
    p_rating,
    trim(p_comment),
    true
  )
  returning id into v_review_id;

  return v_review_id;
end;
$$;

grant execute on function public.submit_card_review(text, text, integer, text)
  to anon, authenticated, service_role;

notify pgrst, 'reload schema';
