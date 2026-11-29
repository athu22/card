# SmartCard Pro — Production Deployment Guide

## 1. Supabase Setup (Database, Auth, Storage, RLS)

1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** in the Supabase Dashboard and run the full contents of:
   `supabase/migrations/0001_initial_schema.sql`
3. Verify under **Database → Tables** that `profiles`, `cards`, and `card_analytics` exist with RLS enabled.
4. Verify under **Storage → Buckets** that `card-media` is created as a **Public** bucket.
5. Copy from **Project Settings → API**:
   - `Project URL`
   - `anon public` key
   - `service_role` secret key (keep server-only for Next.js Admin APIs)
6. To grant Admin Panel access to your account:
   - Sign up via the mobile app or `/admin/login`.
   - Run in Supabase SQL Editor:
     ```sql
     update public.profiles
     set role = 'admin'
     where email = 'your-admin-email@yourdomain.com';
     ```

---

## 2. Public Website & Admin Deployment (Vercel + Custom Domain)

Only **one** Vercel deployment is needed for all customer cards.

1. Import this repository into [Vercel](https://vercel.com).
2. Set the **Root Directory** to `apps/web` (or configure Vercel monorepo build from root).
   - Install Command (from root): `npm install`
   - Build Command: `npm run build`
3. Configure Environment Variables in Vercel:
   - `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.com`
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://YOUR_PROJECT_ID.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your-anon-key`
   - `SUPABASE_SERVICE_ROLE_KEY` = `your-service-role-key`
4. Connect your **Custom Domain** under **Vercel Project → Settings → Domains** (e.g., `yourdomain.com`), and point your DNS `A` / `CNAME` records as instructed by Vercel.
5. Every published card will immediately resolve at:
   `https://yourdomain.com/card/<unique-slug>`

---

## 3. Mobile App Deployment (Expo EAS)

1. Install the EAS CLI and sign in:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Configure `apps/mobile/.env` (and EAS Secrets for cloud builds):
   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   EXPO_PUBLIC_PUBLIC_WEB_URL=https://yourdomain.com
   ```
3. Link your EAS project inside `apps/mobile`:
   ```bash
   cd apps/mobile
   eas init
   ```
   This populates `extra.eas.projectId` in `apps/mobile/app.json`.
4. Build preview/production binaries:
   ```bash
   eas build --platform android --profile preview
   eas build --platform all --profile production
   ```
5. Submit to stores:
   ```bash
   eas submit --platform all --profile production
   ```
