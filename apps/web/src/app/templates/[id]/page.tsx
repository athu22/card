import { normalizeTemplateId, type BusinessCard } from '@smartcard/shared';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { TemplateLivePreviewClient } from '@/components/templates/TemplateLivePreviewClient';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function TemplateLivePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cardId?: string }>;
}) {
  const { id } = await params;
  const { cardId } = await searchParams;
  const templateId = normalizeTemplateId(id);

  const supabase = await createServerSupabaseClient();
  let cards: BusinessCard[] = [];
  let userId: string | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      userId = user.id;
      const { data } = await supabase
        .from('cards')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      cards = (data ?? []) as BusinessCard[];
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdomain.com';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/templates"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Templates
            </Link>
            <span className="text-sm font-extrabold text-slate-900">
              Live Template Preview & Customizer
            </span>
          </div>

          <Link
            href="/"
            className="text-xs font-bold text-blue-600 hover:underline"
          >
            SmartCard Pro
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <TemplateLivePreviewClient
          initialTemplateId={templateId}
          initialCards={cards}
          initialCardId={cardId}
          initialUserId={userId}
          siteUrl={siteUrl}
        />
      </main>
    </div>
  );
}
