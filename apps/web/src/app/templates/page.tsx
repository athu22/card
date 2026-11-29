import { normalizeTemplateId, type BusinessCard } from '@smartcard/shared';
import { ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { TemplatesGalleryClient } from '@/components/templates/TemplatesGalleryClient';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function TemplatesGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ selected?: string }>;
}) {
  const { selected } = await searchParams;
  const supabase = await createServerSupabaseClient();

  let cards: BusinessCard[] = [];
  let userEmail: string | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      userEmail = user.email ?? null;
      const { data } = await supabase
        .from('cards')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      cards = (data ?? []) as BusinessCard[];
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                Template Studio
              </span>
            </div>
          </div>

          <Link
            href="/admin"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Admin Portal
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
            Website Template Selection
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Choose from 8 industry-ready templates. Every template uses your exact
            customer card data and renders dynamically on your single hosted URL.
          </p>
        </div>

        <TemplatesGalleryClient
          initialSelectedId={normalizeTemplateId(selected)}
          initialCards={cards}
          initialUserEmail={userEmail}
        />
      </main>
    </div>
  );
}
