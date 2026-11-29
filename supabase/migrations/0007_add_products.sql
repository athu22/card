-- Add products jsonb array column for Our Products (with photo)
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

alter table public.cards
  add column if not exists products jsonb not null default '[]'::jsonb;

notify pgrst, 'reload schema';
