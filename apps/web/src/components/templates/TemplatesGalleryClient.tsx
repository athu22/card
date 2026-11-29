'use client';

import {
  TEMPLATES,
  type BusinessCard,
  type TemplateId,
  type TemplateTier,
} from '@smartcard/shared';
import { CheckCircle2, Eye, Layers, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TemplateMiniPreview } from './TemplateMiniPreview';

interface TemplatesGalleryClientProps {
  initialSelectedId?: TemplateId;
  initialCards: BusinessCard[];
  initialUserEmail: string | null;
}

export function TemplatesGalleryClient({
  initialSelectedId = 'classic-professional',
  initialCards,
  initialUserEmail,
}: TemplatesGalleryClientProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<TemplateId>(initialSelectedId);
  const [tierFilter, setTierFilter] = useState<'all' | TemplateTier>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [cards, setCards] = useState<BusinessCard[]>(initialCards);
  const [activeCardId, setActiveCardId] = useState<string>(initialCards[0]?.id || '');
  const [userEmail, setUserEmail] = useState<string | null>(initialUserEmail);

  const [showSignIn, setShowSignIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [savingId, setSavingId] = useState<TemplateId | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
    liveSlug?: string | null;
  } | null>(null);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.category)))],
    []
  );

  const visibleTemplates = useMemo(
    () =>
      TEMPLATES.filter((t) => {
        if (tierFilter !== 'all' && t.tier !== tierFilter) return false;
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        return true;
      }),
    [tierFilter, categoryFilter]
  );

  const activeCard = useMemo(
    () => cards.find((c) => c.id === activeCardId) || null,
    [cards, activeCardId]
  );

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setUserEmail(data.user?.email ?? email.trim().toLowerCase());
      const res = await fetch('/api/cards');
      if (res.ok) {
        const json = await res.json();
        const loaded = (json.cards ?? []) as BusinessCard[];
        setCards(loaded);
        if (loaded[0]) setActiveCardId(loaded[0].id);
      }
      setShowSignIn(false);
      router.refresh();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSelectTemplate = async (tplId: TemplateId) => {
    setSelectedId(tplId);
    setStatusMessage(null);

    if (!activeCard) {
      return;
    }

    setSavingId(tplId);
    try {
      const res = await fetch(`/api/cards/${activeCard.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_id: tplId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMessage({
          tone: 'error',
          text: json.error || 'Could not update template.',
        });
        return;
      }

      const updated = json.card as BusinessCard;
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      const tplName = TEMPLATES.find((t) => t.id === tplId)?.name || tplId;
      setStatusMessage({
        tone: 'success',
        text: `Applied "${tplName}" to ${updated.full_name}. Your public website has been updated automatically.`,
        liveSlug: updated.status === 'published' ? updated.slug : null,
      });
      router.refresh();
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Network error while updating template.',
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Customer Card Binding / Sign-in Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              <Layers className="h-4 w-4" />
              Single Dynamic Hosting
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              {userEmail
                ? cards.length > 0
                  ? 'Select a card to update its live website template'
                  : `Signed in as ${userEmail} (no cards created yet)`
                : 'Preview any template live, or sign in to apply directly to your card'}
            </h2>
          </div>

          {userEmail && cards.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={activeCardId}
                onChange={(e) => setActiveCardId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.status})
                  </option>
                ))}
              </select>
              {activeCard?.status === 'published' && activeCard.slug ? (
                <Link
                  href={`/card/${activeCard.slug}`}
                  target="_blank"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  Open Live Site
                </Link>
              ) : null}
            </div>
          ) : !userEmail ? (
            <button
              type="button"
              onClick={() => setShowSignIn((p) => !p)}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              {showSignIn ? 'Close Sign In' : 'Sign In to Apply to Card'}
            </button>
          ) : null}
        </div>

        {showSignIn && !userEmail ? (
          <form
            onSubmit={handleSignIn}
            className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3"
          >
            <input
              type="email"
              required
              placeholder="Account email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {authLoading ? 'Signing In...' : 'Sign In'}
            </button>
            {authError ? (
              <p className="text-xs font-medium text-red-600 sm:col-span-3">{authError}</p>
            ) : null}
          </form>
        ) : null}

        {statusMessage ? (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
              statusMessage.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <span>{statusMessage.text}</span>
            {statusMessage.liveSlug ? (
              <Link
                href={`/card/${statusMessage.liveSlug}`}
                target="_blank"
                className="underline"
              >
                View /card/{statusMessage.liveSlug}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', 'free', 'premium'] as const).map((tier) => {
            const active = tierFilter === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                  active
                    ? tier === 'premium'
                      ? 'bg-violet-600 text-white'
                      : 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tier === 'all' ? 'All Templates (8)' : tier}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Template Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {visibleTemplates.map((tpl) => {
          const isCardCurrent = activeCard?.template_id === tpl.id;
          const isSelected = isCardCurrent || selectedId === tpl.id;
          const isPremium = tpl.tier === 'premium';
          const previewHref = activeCard
            ? `/templates/${tpl.id}?cardId=${encodeURIComponent(activeCard.id)}`
            : `/templates/${tpl.id}`;

          return (
            <div
              key={tpl.id}
              className={`flex flex-col overflow-hidden rounded-3xl border-2 bg-white shadow-sm transition ${
                isSelected ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'
              }`}
            >
              <Link href={previewHref} className="block">
                <TemplateMiniPreview template={tpl} />
              </Link>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {tpl.name}
                      </h3>
                      <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {tpl.category}
                      </span>
                    </div>
                    {isSelected ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                    ) : null}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-4 flex gap-2">
                  <Link
                    href={previewHref}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Live Preview
                  </Link>
                  <button
                    type="button"
                    disabled={savingId === tpl.id}
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white transition disabled:opacity-60 ${
                      isSelected
                        ? 'bg-blue-600'
                        : isPremium
                        ? 'bg-violet-600 hover:bg-violet-700'
                        : 'bg-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {savingId === tpl.id
                      ? 'Applying...'
                      : isCardCurrent
                      ? 'Active'
                      : isSelected
                      ? 'Selected'
                      : 'Select'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
