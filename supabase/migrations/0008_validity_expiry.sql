-- Add validity_years and expires_at on cards for year-based activation & auto-expiry
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

alter table public.cards
  add column if not exists validity_years integer,
  add column if not exists expires_at timestamptz;

create index if not exists idx_cards_expires_at
  on public.cards (expires_at)
  where expires_at is not null;

notify pgrst, 'reload schema';
