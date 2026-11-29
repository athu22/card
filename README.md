# SmartCard Pro

**SmartCard Pro** is a production-ready Digital Business Card Creation and Website Hosting SaaS platform.

Customers design and manage digital business cards from the **Expo React Native mobile app**, and every published card is automatically hosted at a live URL on your single **Next.js** web platform (for example: `https://yourdomain.com/card/rahul-patil`) without needing separate hosting or separate website deployments.

## Architecture Overview

```
┌───────────────────────────┐        ┌──────────────────────────────────┐
│  Mobile App (Expo / RN)   │        │  Public Website & Admin (Next.js)│
│  apps/mobile              │        │  apps/web                        │
│  • Card Builder & Preview │        │  • /card/[slug] (Dynamic SSR)    │
│  • Template Selector      │        │  • 5 Responsive Templates        │
│  • QR Code Generator      │        │  • /api/public/[slug]/vcard      │
│  • WhatsApp Sharing       │        │  • /admin (Protected Console)    │
└─────────────┬─────────────┘        └────────────────┬─────────────────┘
              │                                       │
              └───────────────┬───────────────────────┘
                              ▼
             ┌─────────────────────────────────┐
             │            Supabase             │
             │  • PostgreSQL (cards, profiles) │
             │  • Auth + Row Level Security    │
             │  • Storage (card-media bucket)  │
             │  • RPCs (slug gen, analytics)   │
             └─────────────────────────────────┘
```

## Monorepo Structure

- `packages/shared` — Shared TypeScript types, Zod validation schemas, 5-template registry, slugifier, vCard generator, and WhatsApp share URL builders.
- `supabase/migrations/0001_initial_schema.sql` — Complete PostgreSQL schema, RLS policies, atomic `generate_unique_card_slug` RPC, `track_card_event` analytics RPC, and `card-media` Storage bucket policies.
- `apps/mobile` — Expo + Expo Router + TypeScript + NativeWind mobile application.
- `apps/web` — Next.js 15 App Router + TypeScript + Tailwind CSS public card hosting site, REST APIs, and Admin Panel.
- `docs/DEPLOYMENT.md` — Step-by-step production deployment guide for Supabase, Vercel, Custom Domain, and Expo EAS.

## Core Publishing Flow

1. **Create & Publish**: Customer fills in card details in the mobile app and taps **Publish Card & Generate Website**.
2. **Slug & Persistence**: `generate_unique_card_slug` ensures global slug uniqueness (e.g., `rahul-patil`, `rahul-patil-2`), saves the card to Supabase with `status = 'published'`, and sets `published_at`.
3. **Instant Hosting**: The single Next.js app dynamically serves `https://yourdomain.com/card/rahul-patil` directly from Supabase (`force-dynamic` + `no-store` cache headers).
4. **QR & WhatsApp**: The mobile app renders a live QR code for the public URL (with PNG export/share) and provides one-tap WhatsApp sharing (`https://wa.me/?text=...`).
5. **Auto-Updates & Deactivation**: Editing a card updates Supabase and immediately reflects on the public URL; deactivating sets `status = 'deactivated'`, causing `/card/[slug]` to return `404` ("Digital Card Unavailable").

## Local Development

1. Install dependencies from the repository root:
   ```bash
   npm install
   ```
2. Apply `supabase/migrations/0001_initial_schema.sql` to your Supabase project.
3. Configure environment variables:
   - Copy `apps/web/.env.example` to `apps/web/.env.local`
   - Copy `apps/mobile/.env.example` to `apps/mobile/.env`
4. Start the Next.js public website & API:
   ```bash
   npm run dev:web
   ```
5. Start the Expo mobile app:
   ```bash
   npm run dev:mobile
   ```
