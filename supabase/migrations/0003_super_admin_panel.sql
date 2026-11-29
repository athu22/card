-- SmartCard Pro: Super Admin Panel Migration
-- Adds customer blocking & subscription fields, managed templates,
-- subscription plans, customer subscriptions, and payment transactions.

-- 1. Extend profiles for Customer & Subscription management
alter table public.profiles
  add column if not exists phone text,
  add column if not exists is_blocked boolean not null default false,
  add column if not exists blocked_reason text,
  add column if not exists subscription_status text not null default 'active',
  add column if not exists subscription_expires_at timestamptz;

-- Allow custom admin-added templates on cards (drop rigid static check constraint)
alter table public.cards drop constraint if exists cards_template_id_check;

-- 2. Managed Templates table
create table if not exists public.templates (
  id text primary key,
  name text not null,
  category text not null,
  tier text not null default 'free' check (tier in ('free', 'premium')),
  description text not null default '',
  preview_image_url text,
  preview_bg text not null default '#F8FAFC',
  preview_surface text not null default '#FFFFFF',
  preview_accent text not null default '#2563EB',
  preview_text text not null default '#0F172A',
  is_dark boolean not null default false,
  default_font text not null default 'sans' check (default_font in ('sans', 'serif', 'mono', 'display')),
  default_button_style text not null default 'rounded' check (default_button_style in ('rounded', 'pill', 'sharp', 'outline')),
  layout_variant text not null default 'classic',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.templates enable row level security;

drop trigger if exists set_templates_updated_at on public.templates;
create trigger set_templates_updated_at
  before update on public.templates
  for each row execute function public.handle_updated_at();

drop policy if exists "Public can view active templates" on public.templates;
create policy "Public can view active templates"
  on public.templates for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins can manage templates" on public.templates;
create policy "Admins can manage templates"
  on public.templates for all
  using (public.is_admin())
  with check (public.is_admin());

-- Seed the 8 core templates idempotently
insert into public.templates (
  id, name, category, tier, description,
  preview_bg, preview_surface, preview_accent, preview_text,
  is_dark, default_font, default_button_style, layout_variant, is_active, sort_order
)
values
  ('classic-professional', 'Classic Professional', 'Business', 'free',
   'Clean white card layout with crisp borders, balanced contact grid, and timeless typography.',
   '#F8FAFC', '#FFFFFF', '#2563EB', '#0F172A', false, 'sans', 'rounded', 'classic', true, 1),
  ('premium-business', 'Premium Business', 'Executive', 'premium',
   'Dark obsidian luxury surfaces with champagne gold accents built for founders and executives.',
   '#09090B', '#18181B', '#D4AF37', '#FAFAFA', true, 'serif', 'pill', 'executive', true, 2),
  ('corporate', 'Corporate', 'Enterprise', 'free',
   'Structured navy-and-slate enterprise profile featuring company branding and sharp action controls.',
   '#EFF6FF', '#FFFFFF', '#1E3A8A', '#0F172A', false, 'sans', 'sharp', 'corporate', true, 3),
  ('creative-portfolio', 'Creative Portfolio', 'Design & Media', 'premium',
   'Expressive editorial hero, bold violet highlights, and visual showcase tags for creatives.',
   '#FAF5FF', '#FFFFFF', '#7C3AED', '#1E1B4B', false, 'display', 'pill', 'creative', true, 4),
  ('real-estate', 'Real Estate', 'Property', 'premium',
   'Architectural showcase layout with prominent Google Maps location links and inquiry focus.',
   '#F5F5F4', '#FFFFFF', '#B45309', '#1C1917', false, 'serif', 'rounded', 'realestate', true, 5),
  ('healthcare', 'Healthcare', 'Medical', 'free',
   'Calm clinical teal-and-white design ideal for doctors, clinics, dentists, and wellness specialists.',
   '#F0FDFA', '#FFFFFF', '#0D9488', '#134E4A', false, 'sans', 'pill', 'healthcare', true, 6),
  ('restaurant', 'Restaurant', 'Hospitality', 'premium',
   'Warm bistro aesthetic with rich dark-berry tones, menu/services highlights, and map directions.',
   '#1C1917', '#292524', '#EA580C', '#FAFAF9', true, 'serif', 'rounded', 'restaurant', true, 7),
  ('freelancer', 'Freelancer', 'Independent', 'free',
   'Modern high-contrast bento layout built for solo consultants, developers, and creators.',
   '#0F172A', '#1E293B', '#38BDF8', '#F8FAFC', true, 'mono', 'sharp', 'freelancer', true, 8)
on conflict (id) do nothing;

-- 3. Subscription Plans table
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  price numeric(10, 2) not null default 0,
  currency text not null default 'INR',
  duration_days integer not null default 30,
  features text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscription_plans enable row level security;

drop trigger if exists set_subscription_plans_updated_at on public.subscription_plans;
create trigger set_subscription_plans_updated_at
  before update on public.subscription_plans
  for each row execute function public.handle_updated_at();

drop policy if exists "Public can view active plans" on public.subscription_plans;
create policy "Public can view active plans"
  on public.subscription_plans for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins can manage plans" on public.subscription_plans;
create policy "Admins can manage plans"
  on public.subscription_plans for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.subscription_plans (slug, name, description, price, currency, duration_days, features, is_active)
values
  ('free', 'Starter Free', '1 Digital Business Card with Free Templates and QR Code.', 0, 'INR', 3650,
   array['1 Digital Card', 'Free Website Templates', 'QR Code & WhatsApp Share'], true),
  ('pro', 'Pro Monthly', 'All 8 Premium Templates, Custom Branding, Lead Capture & Analytics.', 499, 'INR', 30,
   array['Up to 5 Digital Cards', 'All Premium Templates', 'Custom Fonts & Colors', 'Lead Inbox & Analytics'], true),
  ('business', 'Business Annual', 'Unlimited Cards, Priority Hosting & Full Custom Branding for Teams.', 3999, 'INR', 365,
   array['Unlimited Cards', 'All Premium Templates', 'Priority Support', 'Team Branding'], true)
on conflict (slug) do nothing;

-- 4. Customer Subscriptions table
create table if not exists public.customer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid references public.subscription_plans(id) on delete set null,
  plan_name text not null,
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled', 'trial')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_subscriptions_user_id on public.customer_subscriptions(user_id);
alter table public.customer_subscriptions enable row level security;

drop trigger if exists set_customer_subscriptions_updated_at on public.customer_subscriptions;
create trigger set_customer_subscriptions_updated_at
  before update on public.customer_subscriptions
  for each row execute function public.handle_updated_at();

drop policy if exists "Owners and admins can view subscriptions" on public.customer_subscriptions;
create policy "Owners and admins can view subscriptions"
  on public.customer_subscriptions for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins can manage subscriptions" on public.customer_subscriptions;
create policy "Admins can manage subscriptions"
  on public.customer_subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Payment Transactions table
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subscription_id uuid references public.customer_subscriptions(id) on delete set null,
  plan_name text not null,
  amount numeric(10, 2) not null default 0,
  currency text not null default 'INR',
  payment_method text not null default 'upi',
  provider_ref text,
  payment_status text not null default 'paid' check (payment_status in ('paid', 'pending', 'failed', 'refunded')),
  subscription_status text not null default 'active' check (subscription_status in ('active', 'expired', 'cancelled', 'trial')),
  paid_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_transactions_user_id on public.payment_transactions(user_id);
create index if not exists idx_payment_transactions_created_at on public.payment_transactions(created_at desc);
alter table public.payment_transactions enable row level security;

drop policy if exists "Owners and admins can view payments" on public.payment_transactions;
create policy "Owners and admins can view payments"
  on public.payment_transactions for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins can manage payments" on public.payment_transactions;
create policy "Admins can manage payments"
  on public.payment_transactions for all
  using (public.is_admin())
  with check (public.is_admin());

-- Grants
grant select on table public.templates to anon, authenticated;
grant select on table public.subscription_plans to anon, authenticated;
grant select on table public.customer_subscriptions to authenticated;
grant select on table public.payment_transactions to authenticated;

grant all privileges on table public.templates to service_role;
grant all privileges on table public.subscription_plans to service_role;
grant all privileges on table public.customer_subscriptions to service_role;
grant all privileges on table public.payment_transactions to service_role;

notify pgrst, 'reload schema';
