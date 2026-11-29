'use client';

import {
  DEFAULT_VISIBLE_SECTIONS,
  TEMPLATES,
  buildPublicCardUrl,
  createSampleBusinessCard,
  getTemplateById,
  type BusinessCard,
  type ButtonStyleOption,
  type FontFamilyOption,
  type SocialLinks,
  type TemplateId,
  type VisibleSections,
} from '@smartcard/shared';
import {
  Check,
  ExternalLink,
  Laptop,
  Plus,
  Save,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TemplateRenderer } from './TemplateRenderer';

const ACCENT_PRESETS = [
  '#2563EB',
  '#7C3AED',
  '#1E3A8A',
  '#D4AF37',
  '#B45309',
  '#0D9488',
  '#EA580C',
  '#38BDF8',
];

const FONT_OPTIONS: Array<{ id: FontFamilyOption; label: string }> = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' },
  { id: 'display', label: 'Display' },
];

const BUTTON_OPTIONS: Array<{ id: ButtonStyleOption; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'pill', label: 'Pill' },
  { id: 'sharp', label: 'Sharp' },
  { id: 'outline', label: 'Outline' },
];

const SECTION_LABELS: Array<{ key: keyof VisibleSections; label: string }> = [
  { key: 'about', label: 'About Business' },
  { key: 'contact', label: 'Contact Details' },
  { key: 'services', label: 'Services' },
  { key: 'social', label: 'Social Media Links' },
  { key: 'map', label: 'Address & Map' },
  { key: 'inquiry', label: 'Inquiry Form' },
];

interface TemplateLivePreviewClientProps {
  initialTemplateId: TemplateId;
  initialCards: BusinessCard[];
  initialCardId?: string;
  initialUserId: string | null;
  siteUrl: string;
}

export function TemplateLivePreviewClient({
  initialTemplateId,
  initialCards,
  initialCardId,
  initialUserId,
  siteUrl,
}: TemplateLivePreviewClientProps) {
  const router = useRouter();
  const initialTemplate = getTemplateById(initialTemplateId);

  const [cards, setCards] = useState<BusinessCard[]>(initialCards);
  const resolvedInitialCard =
    initialCards.find((c) => c.id === initialCardId) || initialCards[0] || null;
  const [selectedCardId, setSelectedCardId] = useState<string>(
    resolvedInitialCard?.id || ''
  );
  const [useOwnCardData, setUseOwnCardData] = useState<boolean>(
    Boolean(resolvedInitialCard)
  );
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  const baseSourceCard = useMemo(() => {
    const picked = cards.find((c) => c.id === selectedCardId);
    if (useOwnCardData && picked) return picked;
    return createSampleBusinessCard(initialTemplate.id);
  }, [cards, selectedCardId, useOwnCardData, initialTemplate.id]);

  const [templateId, setTemplateId] = useState<TemplateId>(initialTemplate.id);
  const [accentColor, setAccentColor] = useState<string>(
    resolvedInitialCard && useOwnCardData
      ? resolvedInitialCard.accent_color || initialTemplate.previewAccent
      : initialTemplate.previewAccent
  );
  const [fontFamily, setFontFamily] = useState<FontFamilyOption>(
    resolvedInitialCard && useOwnCardData
      ? resolvedInitialCard.font_family || initialTemplate.defaultFont
      : initialTemplate.defaultFont
  );
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleOption>(
    resolvedInitialCard && useOwnCardData
      ? resolvedInitialCard.button_style || initialTemplate.defaultButtonStyle
      : initialTemplate.defaultButtonStyle
  );
  const [avatarUrl, setAvatarUrl] = useState<string>(baseSourceCard.avatar_url || '');
  const [coverUrl, setCoverUrl] = useState<string>(baseSourceCard.cover_url || '');
  const [visibleSections, setVisibleSections] = useState<VisibleSections>({
    ...DEFAULT_VISIBLE_SECTIONS,
    ...(baseSourceCard.visible_sections || {}),
  });
  const [services, setServices] = useState<string[]>(baseSourceCard.services || []);
  const [serviceDraft, setServiceDraft] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(
    baseSourceCard.social_links || {}
  );

  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'cover' | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
    slug?: string | null;
  } | null>(null);

  const activeTemplate = useMemo(() => getTemplateById(templateId), [templateId]);
  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) || null,
    [cards, selectedCardId]
  );

  const handleTemplateSwitch = (nextId: TemplateId) => {
    const tpl = getTemplateById(nextId);
    setTemplateId(tpl.id);
    setAccentColor(tpl.previewAccent);
    setFontFamily(tpl.defaultFont);
    setButtonStyle(tpl.defaultButtonStyle);
    setFeedback(null);
  };

  const handleCardSwitch = (cardId: string) => {
    setSelectedCardId(cardId);
    const nextCard = cards.find((c) => c.id === cardId);
    if (nextCard) {
      setUseOwnCardData(true);
      setAccentColor(nextCard.accent_color || activeTemplate.previewAccent);
      setFontFamily(nextCard.font_family || activeTemplate.defaultFont);
      setButtonStyle(nextCard.button_style || activeTemplate.defaultButtonStyle);
      setAvatarUrl(nextCard.avatar_url || '');
      setCoverUrl(nextCard.cover_url || '');
      setVisibleSections({
        ...DEFAULT_VISIBLE_SECTIONS,
        ...(nextCard.visible_sections || {}),
      });
      setServices(nextCard.services || []);
      setSocialLinks(nextCard.social_links || {});
    }
  };

  const handleImageUpload = async (
    kind: 'avatar' | 'cover',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !initialUserId) return;

    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    if (!allowedTypes.has(file.type)) {
      setFeedback({
        tone: 'error',
        text: 'Please upload a JPEG, PNG, WebP, or GIF image.',
      });
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setFeedback({
        tone: 'error',
        text: 'Image must be non-empty and 5 MB or smaller.',
      });
      return;
    }

    setUploadingKind(kind);
    setFeedback(null);
    try {
      const supabase = createClient();
      const rawExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      const filePath = `${initialUserId}/${kind}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('card-media')
        .upload(filePath, file, {
          contentType: file.type,
          cacheControl: '3600',
          upsert: true,
        });
      if (error) {
        setFeedback({ tone: 'error', text: `Upload failed: ${error.message}` });
        return;
      }
      const { data } = supabase.storage.from('card-media').getPublicUrl(filePath);
      if (kind === 'avatar') setAvatarUrl(data.publicUrl);
      else setCoverUrl(data.publicUrl);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to upload image',
      });
    } finally {
      setUploadingKind(null);
      e.target.value = '';
    }
  };

  const handleAddService = () => {
    const trimmed = serviceDraft.trim();
    if (!trimmed || services.length >= 12) return;
    if (!services.includes(trimmed)) {
      setServices((prev) => [...prev, trimmed]);
    }
    setServiceDraft('');
  };

  const handleSaveToCard = async () => {
    if (!selectedCard) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/cards/${selectedCard.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template_id: templateId,
          accent_color: accentColor,
          font_family: fontFamily,
          button_style: buttonStyle,
          avatar_url: avatarUrl,
          cover_url: coverUrl,
          visible_sections: visibleSections,
          services,
          social_links: socialLinks,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ tone: 'error', text: json.error || 'Could not save changes.' });
        return;
      }
      const updated = json.card as BusinessCard;
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setFeedback({
        tone: 'success',
        text: `Saved "${activeTemplate.name}" to ${updated.full_name}. Live website updated automatically!`,
        slug: updated.status === 'published' ? updated.slug : null,
      });
      router.refresh();
    } catch {
      setFeedback({ tone: 'error', text: 'Network error while saving changes.' });
    } finally {
      setSaving(false);
    }
  };

  const previewCard: BusinessCard = useMemo(
    () => ({
      ...baseSourceCard,
      template_id: templateId,
      accent_color: accentColor,
      font_family: fontFamily,
      button_style: buttonStyle,
      avatar_url: avatarUrl || null,
      cover_url: coverUrl || null,
      visible_sections: visibleSections,
      services,
      social_links: socialLinks,
    }),
    [
      baseSourceCard,
      templateId,
      accentColor,
      fontFamily,
      buttonStyle,
      avatarUrl,
      coverUrl,
      visibleSections,
      services,
      socialLinks,
    ]
  );

  const previewUrl = buildPublicCardUrl(
    siteUrl,
    previewCard.slug || 'rahul-patil'
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Customization Controls */}
      <aside className="space-y-5 lg:col-span-5">
        {/* Template Header & Selector */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900">
                  {activeTemplate.name}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white ${
                    activeTemplate.tier === 'premium' ? 'bg-violet-600' : 'bg-blue-600'
                  }`}
                >
                  {activeTemplate.tier}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">
                {activeTemplate.category}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {activeTemplate.description}
          </p>

          <label className="mb-1.5 mt-4 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Switch Template (Same Card Data)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map((tpl) => {
              const active = tpl.id === templateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplateSwitch(tpl.id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{tpl.name}</span>
                  <span
                    style={{ backgroundColor: tpl.previewAccent }}
                    className="ml-2 h-2.5 w-2.5 shrink-0 rounded-full"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Apply to Card Banner */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          {cards.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Target Card
                </label>
                <button
                  type="button"
                  onClick={() => setUseOwnCardData((p) => !p)}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  {useOwnCardData ? 'Preview Sample Data' : 'Use My Card Data'}
                </button>
              </div>
              <select
                value={selectedCardId}
                onChange={(e) => handleCardSwitch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} — /{c.slug || 'draft'}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveToCard}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? 'Updating Live Website...'
                  : 'Select & Update Live Website'}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Testing live with shared sample customer data.
              </p>
              <Link
                href={`/templates?selected=${templateId}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
              >
                Sign in on Templates Gallery to apply to your card
              </Link>
            </div>
          )}

          {feedback ? (
            <div
              className={`mt-3 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                feedback.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <p>{feedback.text}</p>
              {feedback.slug ? (
                <Link
                  href={`/card/${feedback.slug}`}
                  target="_blank"
                  className="mt-1 inline-flex items-center gap-1 underline"
                >
                  Open /card/{feedback.slug}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Visual Customization: Color, Font, Button Style */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900">
            Theme Color, Font & Button Style
          </h2>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Theme Color
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((hex) => {
                const active = accentColor.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      active ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                    }`}
                  >
                    {active ? <Check className="h-4 w-4 text-white" /> : null}
                  </button>
                );
              })}
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                aria-label="Custom theme color"
                className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Font
            </label>
            <div className="grid grid-cols-4 gap-2">
              {FONT_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontFamily(f.id)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    fontFamily === f.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Button Style
            </label>
            <div className="grid grid-cols-4 gap-2">
              {BUTTON_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setButtonStyle(b.id)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    buttonStyle === b.id
                      ? 'bg-violet-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Profile Photo & Cover Image */}
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900">
            Profile Photo & Cover Image
          </h2>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">
                Profile Photo URL
              </label>
              {initialUserId ? (
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-blue-600 hover:underline">
                  <Upload className="h-3 w-3" />
                  {uploadingKind === 'avatar' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload('avatar', e)}
                  />
                </label>
              ) : null}
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://..."
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
              {avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">
                Cover Image URL
              </label>
              {initialUserId ? (
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-violet-600 hover:underline">
                  <Upload className="h-3 w-3" />
                  {uploadingKind === 'cover' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload('cover', e)}
                  />
                </label>
              ) : null}
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://..."
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
              {coverUrl ? (
                <button
                  type="button"
                  onClick={() => setCoverUrl('')}
                  className="rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Website Sections */}
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900">Website Sections</h2>
          <div className="grid grid-cols-2 gap-2">
            {SECTION_LABELS.map(({ key, label }) => {
              const enabled = visibleSections[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setVisibleSections((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    enabled
                      ? 'border-blue-200 bg-blue-50/70 text-blue-900'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  <span
                    className={`ml-2 h-2 w-2 rounded-full ${
                      enabled ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Services */}
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900">Services</h2>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add a service..."
              value={serviceDraft}
              onChange={(e) => setServiceDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddService();
                }
              }}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddService}
              className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {services.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {services.map((s, idx) => (
                <button
                  key={`${s}-${idx}`}
                  type="button"
                  onClick={() =>
                    setServices((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-800 hover:bg-violet-100"
                >
                  {s}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Social Media Links */}
        <div className="space-y-2.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-slate-900">
            Social Media Links
          </h2>
          {(
            [
              ['instagram', 'Instagram URL'],
              ['facebook', 'Facebook URL'],
              ['linkedin', 'LinkedIn URL'],
              ['youtube', 'YouTube URL'],
              ['twitter', 'X / Twitter URL'],
              ['github', 'GitHub URL'],
              ['calendly', 'Booking / Calendly URL'],
            ] as const
          ).map(([field, label]) => (
            <input
              key={field}
              type="url"
              placeholder={label}
              value={socialLinks[field] || ''}
              onChange={(e) =>
                setSocialLinks((prev) => ({ ...prev, [field]: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
          ))}
        </div>
      </aside>

      {/* Right: Live Website Preview Frame */}
      <section className="lg:col-span-7">
        <div className="sticky top-20 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Live Preview: <span className="font-mono text-slate-900">{previewUrl}</span>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  viewport === 'desktop'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Laptop className="h-3.5 w-3.5" />
                Full
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  viewport === 'mobile'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </button>
            </div>
          </div>

          <div
            className={`max-h-[82vh] overflow-y-auto bg-slate-200/60 ${
              viewport === 'mobile' ? 'flex justify-center p-4 sm:p-6' : ''
            }`}
          >
            <div
              className={
                viewport === 'mobile'
                  ? 'w-full max-w-[400px] overflow-hidden rounded-[2.5rem] border-[6px] border-slate-900 shadow-2xl'
                  : 'w-full'
              }
            >
              <TemplateRenderer
                card={previewCard}
                publicUrl={previewUrl}
                previewMode
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
