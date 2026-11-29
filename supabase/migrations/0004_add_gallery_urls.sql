-- Add gallery_urls array column for card photo gallery slider
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

alter table public.cards
  add column if not exists gallery_urls text[] not null default '{}';

notify pgrst, 'reload schema';
