-- Sync newer columns, template constraints, leads table, and reload PostgREST schema cache.
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor.

alter table public.profiles
  add column if not exists plan text not null default 'free';

alter table public.cards
  add column if not exists business_category text,
  add column if not exists google_maps_url text,
  add column if not exists font_family text not null default 'sans',
  add column if not exists button_style text not null default 'rounded',
  add column if not exists visible_sections jsonb not null default '{"about":true,"contact":true,"services":true,"social":true,"map":true,"inquiry":true}'::jsonb;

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

notify pgrst, 'reload schema';
