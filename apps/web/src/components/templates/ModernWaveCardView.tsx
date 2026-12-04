'use client';

import {
  buildCardPdfContent,
  buildDirectWhatsAppChatUrl,
  buildVCardContent,
  buildWhatsAppShareUrl,
  normalizeUrl,
  resolveCardGalleryRows,
  resolveCardGalleryUrls,
  resolveCardProducts,
  resolveGoogleMapsEmbedUrl,
  type BusinessCard,
  type CardReview,
} from '@smartcard/shared';
import {
  BarChart3,
  BrainCircuit,
  Briefcase,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Images,
  IndianRupee,
  Info,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Share2,
  ShoppingBag,
  Smartphone,
  Star,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import React, { useEffect, useRef, useState } from 'react';
import { CommunitiesSection } from './CommunitiesSection';

function MarqueeGalleryRow({
  items,
  direction,
  altPrefix,
  onOpenLightbox,
}: {
  items: Array<{ url: string; originalIndex: number }>;
  direction: 'left' | 'right';
  altPrefix: string;
  onOpenLightbox: (index: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const inViewRef = useRef(true);
  const halfRef = useRef(0);
  const posRef = useRef(0);
  const velocityRef = useRef(0);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Drag / touch state
  const dragActiveRef = useRef(false);
  const didDragRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const startPosRef = useRef(0);
  const lastXRef = useRef(0);
  const lastMoveTimeRef = useRef(0);

  const wrapPos = (pos: number, half: number) => {
    if (half <= 0) return 0;
    let next = pos % half;
    if (next > 0) next -= half;
    if (next <= -half) next += half;
    return next;
  };

  const applyTransform = (pos: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transform = `translate3d(${pos.toFixed(2)}px, 0, 0)`;
  };

  const pauseTemporarily = (delayMs = 1200) => {
    pausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, delayMs);
  };

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track || items.length === 0) return;

    const measure = () => {
      const half = track.scrollWidth / 2;
      if (half > 0) {
        const wasZero = halfRef.current === 0;
        halfRef.current = half;
        if (wasZero && direction === 'right') {
          posRef.current = -half / 2;
          applyTransform(posRef.current);
        } else {
          posRef.current = wrapPos(posRef.current, half);
          applyTransform(posRef.current);
        }
      }
    };

    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(track);
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inViewRef.current = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.01 }
      );
      io.observe(container);
    }

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 42;

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const half = halfRef.current;
      if (half > 0 && inViewRef.current && !dragActiveRef.current) {
        if (Math.abs(velocityRef.current) > 0.2) {
          posRef.current = wrapPos(posRef.current + velocityRef.current, half);
          velocityRef.current *= 0.92;
          applyTransform(posRef.current);
        } else if (!pausedRef.current) {
          velocityRef.current = 0;
          const delta = speedPxPerSec * dtSec;
          posRef.current = wrapPos(
            direction === 'left' ? posRef.current - delta : posRef.current + delta,
            half
          );
          applyTransform(posRef.current);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      io?.disconnect();
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [direction, items.length]);

  const startDrag = (clientX: number, clientY: number) => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    pausedRef.current = true;
    dragActiveRef.current = true;
    didDragRef.current = false;
    velocityRef.current = 0;
    startXRef.current = clientX;
    startYRef.current = clientY;
    lastXRef.current = clientX;
    lastMoveTimeRef.current = performance.now();
    startPosRef.current = posRef.current;
  };

  const moveDrag = (clientX: number, clientY: number) => {
    if (!dragActiveRef.current) return;
    const dx = clientX - startXRef.current;
    const dy = clientY - startYRef.current;
    if (!didDragRef.current && Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
      didDragRef.current = true;
    }
    if (!didDragRef.current) return;

    const now = performance.now();
    const dt = Math.max(now - lastMoveTimeRef.current, 1);
    const stepDx = clientX - lastXRef.current;
    velocityRef.current = Math.max(-24, Math.min(24, (stepDx / dt) * 16));
    lastXRef.current = clientX;
    lastMoveTimeRef.current = now;

    posRef.current = wrapPos(startPosRef.current + dx, halfRef.current);
    applyTransform(posRef.current);
  };

  const endDrag = () => {
    if (!dragActiveRef.current) return;
    dragActiveRef.current = false;
    pauseTemporarily(1200);
    if (didDragRef.current) {
      setTimeout(() => {
        didDragRef.current = false;
      }, 60);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        endDrag();
        pausedRef.current = false;
      }}
      onMouseDown={(e) => {
        if (e.button === 0) startDrag(e.clientX, e.clientY);
      }}
      onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
      onMouseUp={endDrag}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) startDrag(t.clientX, t.clientY);
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) moveDrag(t.clientX, t.clientY);
      }}
      onTouchEnd={endDrag}
      onTouchCancel={endDrag}
      onWheel={(e) => {
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
        if (delta !== 0) {
          posRef.current = wrapPos(posRef.current - delta, halfRef.current);
          applyTransform(posRef.current);
          pauseTemporarily(1200);
        }
      }}
      className="overflow-hidden touch-pan-y select-none cursor-grab active:cursor-grabbing"
    >
      <div
        ref={trackRef}
        style={{ willChange: 'transform' }}
        className="flex w-max gap-2.5"
      >
        {items.map((item, idx) => (
          <button
            key={`${direction}-${item.originalIndex}-${idx}`}
            type="button"
            onClick={() => {
              if (!didDragRef.current) {
                onOpenLightbox(item.originalIndex);
              }
            }}
            className="group relative h-24 w-36 sm:h-28 sm:w-44 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 shadow-xs"
          >
            <img
              src={item.url}
              alt={`${altPrefix} gallery ${item.originalIndex + 1}`}
              className="h-full w-full object-cover pointer-events-none"
              loading="eager"
              decoding="async"
              draggable={false}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export interface ModernWaveTheme {
  id: string;
  accentColor: string;
  gradientFrom: string;
  gradientTo: string;
  pillBg: string;
  callBtnBg: string;
  verifiedColor: string;
  bannerGradient: string;
  bgAtmosphere: string;
}

export const WAVE_THEMES: Record<string, ModernWaveTheme> = {
  blue: {
    id: 'blue',
    accentColor: '#2563EB',
    gradientFrom: '#1E40AF',
    gradientTo: '#3B82F6',
    pillBg: 'bg-blue-600',
    callBtnBg: 'from-blue-500 to-blue-700 shadow-blue-500/25',
    verifiedColor: '#2563EB',
    bannerGradient: 'from-blue-100/70 via-indigo-100/70 to-purple-100/70',
    bgAtmosphere: 'from-blue-50/70 via-indigo-50/40 to-slate-50',
  },
  violet: {
    id: 'violet',
    accentColor: '#7C3AED',
    gradientFrom: '#6D28D9',
    gradientTo: '#8B5CF6',
    pillBg: 'bg-violet-600',
    callBtnBg: 'from-violet-500 to-violet-700 shadow-violet-500/25',
    verifiedColor: '#7C3AED',
    bannerGradient: 'from-purple-100/70 via-violet-100/70 to-pink-100/70',
    bgAtmosphere: 'from-violet-50/70 via-purple-50/40 to-slate-50',
  },
  teal: {
    id: 'teal',
    accentColor: '#0D9488',
    gradientFrom: '#0F766E',
    gradientTo: '#14B8A6',
    pillBg: 'bg-teal-600',
    callBtnBg: 'from-teal-500 to-teal-700 shadow-teal-500/25',
    verifiedColor: '#0D9488',
    bannerGradient: 'from-teal-100/70 via-cyan-100/70 to-blue-100/70',
    bgAtmosphere: 'from-teal-50/70 via-cyan-50/40 to-slate-50',
  },
  gold: {
    id: 'gold',
    accentColor: '#B45309',
    gradientFrom: '#92400E',
    gradientTo: '#D97706',
    pillBg: 'bg-amber-600',
    callBtnBg: 'from-amber-500 to-amber-700 shadow-amber-500/25',
    verifiedColor: '#D97706',
    bannerGradient: 'from-amber-100/70 via-yellow-100/70 to-orange-100/70',
    bgAtmosphere: 'from-amber-50/70 via-yellow-50/40 to-stone-50',
  },
};

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 px-1">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-300" />
      <h3 className="shrink-0 text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
        {title}
      </h3>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-300" />
    </div>
  );
}

const DEFAULT_SERVICES = [
  {
    name: 'Web Development',
    icon: Code2,
    cardBg: 'bg-gradient-to-b from-violet-50/70 to-violet-100/80 border-violet-200/70',
    iconColor: 'text-violet-600',
    color: 'text-violet-600 bg-violet-50 border-violet-100',
  },
  {
    name: 'Mobile App Development',
    icon: Smartphone,
    cardBg: 'bg-gradient-to-b from-sky-50/70 to-sky-100/80 border-sky-200/70',
    iconColor: 'text-blue-600',
    color: 'text-blue-600 bg-sky-50 border-sky-100',
  },
  {
    name: 'Custom Software',
    icon: Layers,
    cardBg: 'bg-gradient-to-b from-emerald-50/70 to-emerald-100/80 border-emerald-200/70',
    iconColor: 'text-emerald-600',
    color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
  {
    name: 'Data Analytics',
    icon: BarChart3,
    cardBg: 'bg-gradient-to-b from-amber-50/70 to-amber-100/80 border-amber-200/70',
    iconColor: 'text-amber-600',
    color: 'text-amber-600 bg-amber-50 border-amber-100',
  },
  {
    name: 'AI / ML Solutions',
    icon: BrainCircuit,
    cardBg: 'bg-gradient-to-b from-rose-50/70 to-rose-100/80 border-rose-200/70',
    iconColor: 'text-rose-500',
    color: 'text-rose-500 bg-rose-50 border-rose-100',
  },
];

export interface ModernWaveCardViewProps {
  card: BusinessCard;
  publicUrl: string;
  themeVariant?: 'blue' | 'violet' | 'teal' | 'gold';
  previewMode?: boolean;
}

export function ModernWaveCardView({
  card,
  publicUrl,
  themeVariant = 'blue',
  previewMode = false,
}: ModernWaveCardViewProps) {
  const baseTheme = WAVE_THEMES[themeVariant] || WAVE_THEMES.blue;
  const theme = card.accent_color
    ? {
        ...baseTheme,
        accentColor: card.accent_color,
        gradientFrom: card.accent_color,
        gradientTo: `${card.accent_color}cc`,
        verifiedColor: card.accent_color,
      }
    : baseTheme;
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [reviews, setReviews] = useState<CardReview[]>(() => card.reviews || []);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewName, setReviewName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const galleryUrls = resolveCardGalleryUrls(card);
  const galleryRows = resolveCardGalleryRows(card);
  const hasDedicatedGalleryRows =
    Array.isArray(card.social_links?.gallery_rows) &&
    card.social_links.gallery_rows.some((r) => Array.isArray(r) && r.length > 0);
  const productsList = resolveCardProducts(card);
  const inquiryFormRef = useRef<HTMLDivElement | null>(null);
  const showMapSection = card.visible_sections?.map !== false;
  const mapEmbedUrl = showMapSection
    ? card.map_embed_url || resolveGoogleMapsEmbedUrl(card.google_maps_url, card.address)
    : null;
  const mapExternalUrl =
    showMapSection && (card.google_maps_url || card.address)
      ? card.google_maps_url
        ? normalizeUrl(card.google_maps_url)
        : `https://maps.google.com/?q=${encodeURIComponent(card.address || '')}`
      : null;

  const buildGalleryRowFromUrls = (urls: string[]) => {
    if (urls.length === 0) return [] as Array<{ url: string; originalIndex: number }>;
    const mapped = urls.map((url) => {
      const idx = galleryUrls.indexOf(url);
      return { url, originalIndex: idx >= 0 ? idx : 0 };
    });
    const base = [...mapped];
    while (base.length < 4) {
      base.push(...mapped);
    }
    return [...base, ...base];
  };

  const buildGalleryRow = (offset: number) => {
    if (galleryUrls.length === 0) return [] as Array<{ url: string; originalIndex: number }>;
    const rotated = galleryUrls.map((_, i) => {
      const idx = (i + offset) % galleryUrls.length;
      return { url: galleryUrls[idx], originalIndex: idx };
    });
    const base = [...rotated];
    while (base.length < 4) {
      base.push(...rotated);
    }
    return [...base, ...base];
  };

  // Form states
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadMsg, setLeadMsg] = useState('');
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadFeedback, setLeadFeedback] = useState<string | null>(null);
  const [waSharePhone, setWaSharePhone] = useState('');
  const [waShareError, setWaShareError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const trackEvent = (eventType: 'whatsapp_click' | 'save_contact' | 'qr_scan') => {
    if (previewMode || !card.slug) return;
    fetch(`/api/public/${encodeURIComponent(card.slug)}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_type: eventType }),
      keepalive: true,
    }).catch(() => {});
  };

  const whatsappDirectUrl = card.whatsapp
    ? buildDirectWhatsAppChatUrl(card.whatsapp, card.full_name)
    : null;

  const whatsappShareUrl = buildWhatsAppShareUrl({
    cardName: card.full_name,
    jobTitle: card.job_title,
    company: card.company,
    publicUrl,
    phone: card.phone || card.whatsapp,
    tagline: card.tagline,
    bio: card.bio,
    services: card.services,
  });

  const handleShareToWhatsAppNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = waSharePhone.replace(/[^\d]/g, '');
    if (digits.length < 10) {
      setWaShareError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setWaShareError(null);
    const targetUrl = buildWhatsAppShareUrl({
      cardName: card.full_name,
      jobTitle: card.job_title,
      company: card.company,
      publicUrl,
      recipientPhone: digits,
      phone: card.phone || card.whatsapp,
      tagline: card.tagline,
      bio: card.bio,
      services: card.services,
    });
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  const whatsappUrl = whatsappDirectUrl || whatsappShareUrl;
  const phoneUrl = card.phone ? `tel:${card.phone}` : whatsappUrl;

  const vcardUrl =
    !previewMode && card.slug
      ? `/api/public/${encodeURIComponent(card.slug)}/vcard`
      : '#';

  const handleSaveContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackEvent('save_contact');
    if (previewMode || !card.slug) {
      e.preventDefault();
      const vcf = buildVCardContent(card, publicUrl);
      const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${card.slug || 'contact'}.vcf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${card.full_name} — Digital Business Card`,
          text: `Hello, here is ${card.full_name}'s digital business card:`,
          url: publicUrl,
        });
        return;
      } catch {
        // Fallback
      }
    }
    // Fallback: copy link
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.open(whatsappShareUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim()) return;
    if (previewMode) {
      setLeadFeedback('Preview Mode: Inquiries are routed to your card leads inbox.');
      return;
    }
    if (!card.slug) return;
    setLeadSubmitting(true);
    setLeadFeedback(null);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(card.slug)}/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitor_name: leadName,
          visitor_phone: leadPhone,
          visitor_email: leadEmail,
          message: leadMsg,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLeadFeedback(json.error || 'Could not send inquiry.');
        return;
      }
      setLeadName('');
      setLeadPhone('');
      setLeadEmail('');
      setLeadMsg('');
      setLeadFeedback('Message sent successfully!');
    } catch {
      setLeadFeedback('Network error. Please try again.');
    } finally {
      setLeadSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewRating < 1 || reviewRating > 5) {
      setReviewFeedback({ type: 'error', text: 'Please select a star rating (1–5).' });
      return;
    }
    if (reviewName.trim().length < 2) {
      setReviewFeedback({ type: 'error', text: 'Please enter your name (min 2 characters).' });
      return;
    }
    if (reviewComment.trim().length < 3) {
      setReviewFeedback({ type: 'error', text: 'Please write your feedback (min 3 characters).' });
      return;
    }

    if (previewMode) {
      const previewReview: CardReview = {
        id: `preview-${Date.now()}`,
        card_id: card.id,
        reviewer_name: reviewName.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
        created_at: new Date().toISOString(),
      };
      setReviews((prev) => [previewReview, ...prev]);
      setReviewRating(0);
      setReviewName('');
      setReviewComment('');
      setReviewFeedback({ type: 'success', text: 'Preview Mode: Thank you for your feedback!' });
      return;
    }

    if (!card.slug) return;
    setReviewSubmitting(true);
    setReviewFeedback(null);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(card.slug)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewer_name: reviewName.trim(),
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReviewFeedback({
          type: 'error',
          text: json.error || 'Could not submit feedback.',
        });
        return;
      }
      if (json.review) {
        setReviews((prev) => [json.review as CardReview, ...prev]);
      }
      setReviewRating(0);
      setReviewName('');
      setReviewComment('');
      setReviewFeedback({ type: 'success', text: 'Thank you! Your review has been submitted.' });
    } catch {
      setReviewFeedback({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Services list (custom services or default services)
  const servicesList =
    card.services && card.services.length > 0
      ? card.services.map((name, i) => {
          const fallback = DEFAULT_SERVICES[i % DEFAULT_SERVICES.length];
          return {
            name,
            icon: fallback.icon,
            cardBg: fallback.cardBg,
            iconColor: fallback.iconColor,
            color: fallback.color,
          };
        })
      : DEFAULT_SERVICES;

  // Social links
  const socials = card.social_links || {};
  const socialItems = [
    socials.linkedin
      ? { label: 'LinkedIn', url: socials.linkedin, bg: 'bg-[#0A66C2]' }
      : null,
    socials.instagram
      ? { label: 'Instagram', url: socials.instagram, bg: 'bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]' }
      : null,
    socials.youtube
      ? { label: 'YouTube', url: socials.youtube, bg: 'bg-[#FF0000]' }
      : null,
    socials.facebook
      ? { label: 'Facebook', url: socials.facebook, bg: 'bg-[#1877F2]' }
      : null,
    socials.twitter
      ? { label: 'X', url: socials.twitter, bg: 'bg-black' }
      : null,
  ].filter(Boolean) as Array<{ label: string; url: string; bg: string }>;

  const initials = (card.full_name || 'SC')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className={`min-h-screen w-full bg-gradient-to-b ${theme.bgAtmosphere} p-0 sm:px-4 sm:py-8 md:py-12 flex justify-center`}>
      <main className="w-full min-h-screen sm:min-h-0 sm:max-w-md bg-white/90 backdrop-blur-xl sm:rounded-[2.25rem] sm:shadow-2xl sm:border sm:border-slate-200/80 overflow-hidden flex flex-col justify-between relative pb-10">

        {/* Hero Cover / Wave Canvas + Avatar */}
        <div className="relative w-full pb-2">
          {card.cover_url ? (
            <div className="relative w-full overflow-hidden bg-slate-50">
              <img
                src={card.cover_url}
                alt={`${card.company || card.full_name} cover`}
                className="block w-full h-auto max-h-80 object-contain mx-auto"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/15 to-transparent" />
            </div>
          ) : (
            <div className="relative w-full h-44 sm:h-48 overflow-hidden">
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 500 200"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id={`wave-grad-${theme.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={theme.gradientFrom} />
                    <stop offset="100%" stopColor={theme.gradientTo} />
                  </linearGradient>
                </defs>
                <path
                  d="M 0,0 L 500,0 L 500,120 Q 380,190 250,130 Q 120,70 0,160 Z"
                  fill={`url(#wave-grad-${theme.id})`}
                  opacity="0.9"
                />
                <path
                  d="M 0,0 L 500,0 L 500,80 Q 370,160 250,105 Q 130,50 0,110 Z"
                  fill="#ffffff"
                  opacity="0.2"
                />
              </svg>
            </div>
          )}

          {/* Centered Avatar with Verified Badge */}
          <div className="relative z-10 -mt-12 sm:-mt-14 flex justify-center">
            <div className="relative">
              {card.avatar_url ? (
                <img
                  src={card.avatar_url}
                  alt={card.full_name}
                  className="h-28 w-28 sm:h-32 sm:w-32 rounded-[2.25rem] border-4 border-white object-cover shadow-xl bg-slate-100"
                />
              ) : (
                <div
                  style={{ backgroundColor: theme.accentColor }}
                  className="h-28 w-28 sm:h-32 sm:w-32 rounded-[2.25rem] border-4 border-white flex items-center justify-center text-3xl font-black text-white shadow-xl"
                >
                  {initials}
                </div>
              )}

              {/* Verified Blue Checkmark Badge */}
              <div
                style={{ backgroundColor: theme.verifiedColor }}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow-md"
                title="Verified Profile"
              >
                <Check className="h-4 w-4 stroke-[3]" />
              </div>
            </div>
          </div>
        </div>

        {/* Identity & Subtitle Section */}
        <div className="px-5 text-center mt-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            {card.full_name}
          </h1>

          {/* Designation Pill Badge */}
          <div className="mt-2 inline-flex items-center rounded-full px-4 py-1 text-xs font-bold text-white shadow-sm" style={{ backgroundColor: theme.accentColor }}>
            {card.job_title}
          </div>

          {/* Company Name */}
          {card.company ? (
            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800">
              <Building2 className="h-4 w-4" style={{ color: theme.accentColor }} />
              <span>{card.company}</span>
            </div>
          ) : null}

          {/* Tagline & Full Bio / Description */}
          {card.tagline ? (
            <div className="mt-2.5 mx-auto max-w-sm flex items-center justify-center gap-2 text-xs text-slate-600 font-semibold leading-relaxed">
              <span className="h-px w-6 shrink-0 bg-slate-200" />
              <p className="whitespace-pre-line">{card.tagline}</p>
              <span className="h-px w-6 shrink-0 bg-slate-200" />
            </div>
          ) : null}

          {card.bio && card.bio.trim() !== (card.tagline || '').trim() ? (
            <p className="mt-2 mx-auto max-w-sm text-xs text-slate-500 font-medium leading-relaxed whitespace-pre-line">
              {card.bio}
            </p>
          ) : null}
        </div>

        {/* Action Blocks & Cards */}
        <div className="px-4 sm:px-5 space-y-4 mt-5">

          {/* 1. Primary 4-Button Quick Action Dock */}
          <div className="grid grid-cols-4 gap-2">
            {/* WhatsApp */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#10B981] to-[#059669] py-3 px-1 text-white shadow-md shadow-emerald-500/20 transition hover:opacity-95 active:scale-95"
            >
              <MessageCircle className="h-5 w-5" />
              <span className="text-[11px] font-bold">WhatsApp</span>
            </a>

            {/* Call Now */}
            <a
              href={phoneUrl}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b ${theme.callBtnBg} py-3 px-1 text-white shadow-md transition hover:opacity-95 active:scale-95`}
            >
              <Phone className="h-5 w-5" />
              <span className="text-[11px] font-bold">Call Now</span>
            </a>

            {/* Save Contact */}
            <a
              href={vcardUrl}
              onClick={handleSaveContact}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 py-3 px-1 text-slate-800 shadow-md transition hover:bg-slate-50 active:scale-95"
            >
              <UserPlus className="h-5 w-5" style={{ color: theme.accentColor }} />
              <span className="text-[11px] font-bold">Save Contact</span>
            </a>

            {/* Share */}
            <button
              type="button"
              onClick={handleShare}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 py-3 px-1 text-slate-800 shadow-md transition hover:bg-slate-50 active:scale-95"
            >
              <Share2 className="h-5 w-5" style={{ color: theme.accentColor }} />
              <span className="text-[11px] font-bold">
                {copied ? 'Copied!' : 'Share'}
              </span>
            </button>
          </div>

          {/* 1.5 Experience & Impact Highlights Bar */}
          {(() => {
            const defaultHighlights = [
              { value: '1+ Year', label: 'Experience', Icon: Briefcase },
              { value: '50+', label: 'Students Trained', Icon: Users },
              { value: '10+', label: 'Projects Delivered', Icon: Code2 },
            ];
            const icons = [Briefcase, Users, Code2];
            const customList = Array.isArray(socials.highlights)
              ? socials.highlights
                  .map((h, i) => ({
                    value: (h?.value || '').trim(),
                    label: (h?.label || '').trim(),
                    Icon: icons[i % icons.length],
                  }))
                  .filter((h) => h.value || h.label)
              : [];
            const items = customList.length > 0 ? customList : defaultHighlights;
            const gridCols =
              items.length === 1
                ? 'grid-cols-1'
                : items.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3';

            return (
              <div className="rounded-2xl border border-blue-100/80 bg-gradient-to-r from-slate-50/90 via-blue-50/40 to-slate-50/90 px-2 py-3 shadow-xs">
                <div className={`grid ${gridCols} divide-x divide-slate-200/80`}>
                  {items.map((item, idx) => {
                    const ItemIcon = item.Icon;
                    return (
                      <div
                        key={`highlight-${idx}`}
                        className="flex items-center justify-center gap-1.5 sm:gap-2 px-1.5"
                      >
                        <ItemIcon
                          className="h-4 w-4 sm:h-5 sm:w-5 shrink-0"
                          style={{ color: theme.accentColor }}
                        />
                        <div className="min-w-0 text-left">
                          {item.value ? (
                            <p className="text-xs sm:text-sm font-black leading-tight text-slate-900">
                              {item.value}
                            </p>
                          ) : null}
                          {item.label ? (
                            <p className="text-[9.5px] sm:text-[10px] font-semibold text-slate-600 leading-tight">
                              {item.label}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 2. Our Services Section */}
          <div className="space-y-2.5 pt-1">
            <SectionHeading title="Our Services" />

            {/* Pastel Services Cards */}
            <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {servicesList.slice(0, 10).map((service, idx) => {
                const Icon = service.icon;
                return (
                  <button
                    key={`${service.name}-${idx}`}
                    type="button"
                    onClick={() => setShowInquiryModal(true)}
                    className={`flex min-w-[82px] flex-1 flex-col items-center justify-center text-center px-2 py-3 rounded-2xl border shadow-sm transition hover:scale-[1.03] active:scale-[0.98] ${service.cardBg}`}
                  >
                    <Icon className={`h-6 w-6 shrink-0 ${service.iconColor}`} />
                    <span className="mt-2 text-[11px] font-bold text-slate-800 leading-snug line-clamp-2">
                      {service.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2.2 Communities & Associations */}
          <CommunitiesSection card={card} accentColor={theme.accentColor} />

          {/* 2.3 Our Products (with Photo) */}
          {productsList.length > 0 ? (
            <div className="space-y-2.5 pt-1">
              <SectionHeading title="Our Products" />

              <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {productsList.map((prod) => (
                  <div
                    key={prod.id}
                    className="w-44 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-100 bg-white/95 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-28 w-full bg-slate-100 flex items-center justify-center overflow-hidden">
                        {prod.photo_url ? (
                          <img
                            src={prod.photo_url}
                            alt={prod.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <ShoppingBag className="h-7 w-7 text-slate-300" />
                        )}
                        {prod.price ? (
                          <span
                            style={{ backgroundColor: theme.accentColor }}
                            className="absolute bottom-2 left-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs"
                          >
                            {prod.price}
                          </span>
                        ) : null}
                      </div>
                      <div className="p-2.5">
                        <h4 className="text-xs font-extrabold text-slate-900 line-clamp-1">
                          {prod.name}
                        </h4>
                        {prod.description ? (
                          <p className="mt-0.5 text-[10px] text-slate-500 line-clamp-2 leading-snug">
                            {prod.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="px-2.5 pb-2.5">
                      {prod.link_url ? (
                        <a
                          href={normalizeUrl(prod.link_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ borderColor: `${theme.accentColor}40`, color: theme.accentColor }}
                          className="flex w-full items-center justify-center gap-1 rounded-xl border bg-white py-1.5 text-[11px] font-bold transition hover:bg-slate-50"
                        >
                          <span>View Product</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setLeadMsg(`Hi, I am interested in your product: ${prod.name}${prod.price ? ` (${prod.price})` : ''}.`);
                            inquiryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }}
                          style={{ backgroundColor: `${theme.accentColor}12`, color: theme.accentColor }}
                          className="w-full rounded-xl py-1.5 text-[11px] font-bold transition hover:opacity-85"
                        >
                          Enquire Now
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* 2.4 Payment QR & UPI Section */}
          {socials.payment_qr_url || socials.upi_id ? (
            <div className="space-y-2.5 pt-1">
              <SectionHeading title="Scan & Pay" />
              <div className="rounded-3xl border border-emerald-100 bg-white/95 p-5 shadow-sm flex flex-col items-center justify-center text-center space-y-3">

              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
                {socials.payment_qr_url ? (
                  <img
                    src={socials.payment_qr_url}
                    alt={`${card.company || card.full_name} Payment QR`}
                    className="h-48 w-48 object-contain rounded-xl"
                    loading="lazy"
                  />
                ) : socials.upi_id ? (
                  <QRCodeCanvas
                    value={`upi://pay?pa=${encodeURIComponent(socials.upi_id.trim())}&pn=${encodeURIComponent(card.company || card.full_name)}&cu=INR`}
                    size={180}
                    level="M"
                    includeMargin={false}
                    fgColor="#0f172a"
                    bgColor="#ffffff"
                  />
                ) : null}
              </div>

              {socials.upi_id ? (
                <div className="w-full space-y-2">
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <span className="text-xs font-bold text-slate-700 truncate">
                      {socials.upi_id}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(socials.upi_id || '');
                          setCopiedUpi(true);
                          setTimeout(() => setCopiedUpi(false), 2000);
                        } catch {
                          // Ignore clipboard failure
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-700 shadow-xs border border-slate-200 hover:bg-slate-100"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(socials.upi_id.trim())}&pn=${encodeURIComponent(card.company || card.full_name)}&cu=INR`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span>Pay via UPI App</span>
                  </a>
                </div>
              ) : (
                <p className="text-[11px] font-medium text-slate-500">
                  Scan using GPay, PhonePe, Paytm, or any UPI app
                </p>
              )}
              </div>
            </div>
          ) : null}

          {/* 2.5 Alternating 3-Row Marquee Gallery (Left -> Right -> Left) */}
          {galleryUrls.length > 0 ? (
            <div className="space-y-2.5 pt-1">
              <SectionHeading title="Gallery" />

              {galleryUrls.length === 1 ? (
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="relative h-40 w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-100 shadow-xs"
                >
                  <img
                    src={galleryUrls[0]}
                    alt={`${card.company || card.full_name} gallery 1`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </button>
              ) : (
                <div className="space-y-2.5 overflow-hidden">
                  {(
                    [
                      { dir: 'left' as const, offset: 0, rowUrls: galleryRows[0] },
                      { dir: 'right' as const, offset: 1, rowUrls: galleryRows[1] },
                      {
                        dir: 'left' as const,
                        offset: 2 % galleryUrls.length,
                        rowUrls: galleryRows[2],
                      },
                    ] as const
                  )
                    .filter((row) => !hasDedicatedGalleryRows || row.rowUrls.length > 0)
                    .map((row, rowIdx) => (
                      <MarqueeGalleryRow
                        key={`gallery-row-${rowIdx}`}
                        items={
                          hasDedicatedGalleryRows
                            ? buildGalleryRowFromUrls(row.rowUrls)
                            : buildGalleryRow(row.offset)
                        }
                        direction={row.dir}
                        altPrefix={card.company || card.full_name}
                        onOpenLightbox={(index) => setLightboxIndex(index)}
                      />
                    ))}
                </div>
              )}
            </div>
          ) : null}

          {/* 3. Dedicated Professional Contact Us Section */}
          {card.phone || card.whatsapp || card.email || card.website || card.address ? (
            <div className="space-y-2.5 pt-2">
              <SectionHeading title="Contact Us" />

              <div className="w-full rounded-3xl border border-slate-100 bg-white/95 px-4 py-1.5 shadow-sm divide-y divide-slate-100">
                {card.phone ? (
                  <a
                    href={`tel:${card.phone}`}
                    className="flex items-center justify-between gap-3 py-3 text-slate-700 hover:text-slate-950 transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Phone className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Phone
                        </p>
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {card.phone}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500 transition" />
                  </a>
                ) : null}

                {card.whatsapp ? (
                  <a
                    href={buildDirectWhatsAppChatUrl(card.whatsapp, card.full_name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('whatsapp_click')}
                    className="flex items-center justify-between gap-3 py-3 text-slate-700 hover:text-slate-950 transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <MessageCircle className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          WhatsApp
                        </p>
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {card.whatsapp}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500 transition" />
                  </a>
                ) : null}

                {card.email ? (
                  <a
                    href={`mailto:${card.email}`}
                    className="flex items-center justify-between gap-3 py-3 text-slate-700 hover:text-slate-950 transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                        <Mail className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Email
                        </p>
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {card.email}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500 transition" />
                  </a>
                ) : null}

                {card.website ? (
                  <a
                    href={normalizeUrl(card.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 py-3 text-slate-700 hover:text-slate-950 transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                        <Globe className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Website
                        </p>
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {card.website.replace(/^https?:\/\//, '')}
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500 transition" />
                  </a>
                ) : null}

                {card.address ? (
                  <a
                    href={
                      card.google_maps_url
                        ? normalizeUrl(card.google_maps_url)
                        : `https://maps.google.com/?q=${encodeURIComponent(card.address)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-3 py-3 text-slate-700 hover:text-slate-950 transition group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 mt-0.5">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Address
                        </p>
                        <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                          {card.address}
                        </p>
                        <span
                          className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold"
                          style={{ color: theme.accentColor }}
                        >
                          <span>View on Google Maps</span>
                          <ExternalLink className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* 3.5 Small Interactive Location Map */}
          {mapExternalUrl ? (
            <div className="space-y-2.5 pt-1">
              <SectionHeading title="Location" />

              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-xs">
                {mapEmbedUrl ? (
                  <div className="relative">
                    <iframe
                      title={`${card.company || card.full_name} location map`}
                      src={mapEmbedUrl}
                      className="h-40 sm:h-44 w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    <a
                      href={mapExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-slate-900 shadow-md ring-1 ring-black/5 backdrop-blur-sm transition hover:bg-white"
                    >
                      <MapPin className="h-3 w-3" style={{ color: theme.accentColor }} />
                      <span>Open in Maps</span>
                      <ExternalLink className="h-3 w-3 text-slate-500" />
                    </a>
                  </div>
                ) : (
                  <a
                    href={mapExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block h-36 w-full overflow-hidden bg-[#eef2f6]"
                  >
                    {/* Stylized Mini-Map Visual Fallback */}
                    <svg
                      className="absolute inset-0 h-full w-full"
                      viewBox="0 0 400 160"
                      preserveAspectRatio="none"
                    >
                      <rect width="400" height="160" fill="#eef2f6" />
                      <rect x="20" y="16" width="85" height="48" rx="6" fill="#d9ead3" />
                      <rect x="275" y="90" width="105" height="54" rx="6" fill="#cfe2f3" />
                      <path d="M0 42 L400 72" stroke="#ffffff" strokeWidth="8" />
                      <path d="M0 112 L400 94" stroke="#ffffff" strokeWidth="6" />
                      <path d="M125 0 L155 160" stroke="#ffffff" strokeWidth="8" />
                      <path d="M255 0 L235 160" stroke="#ffffff" strokeWidth="6" />
                      <path d="M0 42 L400 72" stroke="#cbd5e1" strokeWidth="1" opacity="0.5" />
                      <path d="M125 0 L155 160" stroke="#cbd5e1" strokeWidth="1" opacity="0.5" />
                    </svg>
                    <div className="relative z-10 flex h-full flex-col items-center justify-center p-4">
                      <div
                        style={{ backgroundColor: theme.accentColor }}
                        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-white shadow-lg transition group-hover:scale-110"
                      >
                        <MapPin className="h-5 w-5" />
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-md ring-1 ring-black/5">
                        <span className="max-w-[200px] truncate">
                          {card.address || 'Open Location in Google Maps'}
                        </span>
                        <ExternalLink className="h-3 w-3 text-slate-500" />
                      </span>
                    </div>
                  </a>
                )}
              </div>
            </div>
          ) : null}

          {/* 4. Connect With Us Social Media Dock */}
          {socialItems.length > 0 ? (
            <div className="space-y-2.5 text-center pt-2">
              <SectionHeading title="Connect With Us" />
              <div className="flex items-center justify-center gap-2.5">
                {socialItems.map((s) => (
                  <a
                    key={s.label}
                    href={normalizeUrl(s.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-white shadow-sm transition hover:scale-110 active:scale-95 ${s.bg}`}
                    title={s.label}
                  >
                    <span className="text-xs font-bold">{s.label[0]}</span>
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {/* 5. Direct Inquiry Form (Inline) */}
          {card.visible_sections?.inquiry !== false ? (
            <div
              ref={inquiryFormRef}
              className="mt-2 rounded-3xl border border-slate-100 bg-white/95 p-4 shadow-sm space-y-3.5"
            >
              <form onSubmit={handleSubmitLead} className="space-y-2.5">
                <h5 className="text-xs font-extrabold text-slate-800 px-0.5">
                  Send an Inquiry to {card.full_name}
                </h5>
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Your message or inquiry..."
                  value={leadMsg}
                  onChange={(e) => setLeadMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                {leadFeedback ? (
                  <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
                    {leadFeedback}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={leadSubmitting}
                  style={{ backgroundColor: theme.accentColor }}
                  className="w-full py-3 text-xs font-bold text-white transition rounded-xl hover:opacity-95 disabled:opacity-60 shadow-md active:scale-[0.99]"
                >
                  {leadSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          ) : null}

          {/* 5.5 Customer Reviews & Give Feedback */}
          {card.visible_sections?.reviews !== false ? (
            <div className="mt-2 space-y-3">
              <div className="text-center space-y-1.5">
                <SectionHeading title="Reviews" />
                {reviews.length > 0 ? (
                  <p className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span>
                      {(
                        reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) /
                        reviews.length
                      ).toFixed(1)}
                    </span>
                    <span className="text-amber-600/80">
                      • {reviews.length} {reviews.length === 1 ? 'Review' : 'Reviews'}
                    </span>
                  </p>
                ) : null}
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-5 shadow-md text-white">
                <form onSubmit={handleSubmitReview} className="space-y-3 text-center">
                  <h4 className="text-sm font-extrabold tracking-tight text-white">
                    Give Feedback
                  </h4>

                  <div
                    className="flex items-center justify-center gap-1.5"
                    onMouseLeave={() => setReviewHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= (reviewHoverRating || reviewRating);
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          onMouseEnter={() => setReviewHoverRating(star)}
                          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          className="p-0.5 transition-transform hover:scale-110 active:scale-95"
                        >
                          <Star
                            className={`h-6 w-6 transition-colors ${
                              active
                                ? 'fill-amber-300 text-amber-300 drop-shadow-xs'
                                : 'fill-white/25 text-white/35'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Name"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-white/60"
                  />

                  <textarea
                    rows={3}
                    required
                    placeholder="Write your feedback..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-white/60"
                  />

                  {reviewFeedback ? (
                    <p
                      className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                        reviewFeedback.type === 'success'
                          ? 'bg-emerald-500/25 border border-emerald-200/40 text-white'
                          : 'bg-rose-500/30 border border-rose-200/40 text-white'
                      }`}
                    >
                      {reviewFeedback.text}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="inline-flex items-center justify-center rounded-xl border border-white/35 bg-white/15 px-6 py-2.5 text-xs font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-white/25 disabled:opacity-60 active:scale-[0.98]"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </form>
              </div>

              {reviews.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                    Customer Reviews ({reviews.length})
                  </p>
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-slate-100 bg-white/95 p-3.5 shadow-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 truncate">
                          {rev.reviewer_name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3.5 w-3.5 ${
                                star <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-slate-200 text-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>
                      <p className="text-[10px] font-medium text-slate-400">
                        {new Date(rev.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 6. Large QR Code Scanner at the Bottom */}
          <div className="mt-2 rounded-3xl border border-slate-100 bg-white/95 p-5 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
              <QRCodeCanvas
                value={publicUrl}
                size={180}
                level="M"
                includeMargin={false}
                fgColor="#0f172a"
                bgColor="#ffffff"
                imageSettings={
                  card.logo_url
                    ? {
                        src: card.logo_url,
                        x: undefined,
                        y: undefined,
                        height: 38,
                        width: 38,
                        excavate: true,
                      }
                    : undefined
                }
              />
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-xs font-extrabold text-slate-900">
              <QrCode className="h-4 w-4" style={{ color: theme.accentColor }} />
              <span>Scan QR to Save Contact</span>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              Point your phone camera to open &amp; save this digital card
            </p>
          </div>

          {/* 7. Share Profile Directly to Any WhatsApp Number */}
          <div className="mt-2 rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 p-4 shadow-sm">
            <form onSubmit={handleShareToWhatsAppNumber} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-black text-slate-900">
                    Share Profile on WhatsApp
                  </h4>
                  <p className="text-[11px] font-medium text-slate-500">
                    Enter mobile number to send {card.full_name}&apos;s card on WhatsApp
                  </p>
                </div>
              </div>

              <div className="flex items-stretch gap-2">
                <div className="flex items-center rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600">
                  +91
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="Enter mobile number"
                  value={waSharePhone}
                  onChange={(e) => {
                    setWaSharePhone(e.target.value);
                    if (waShareError) setWaShareError(null);
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600 active:scale-[0.98]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </button>
              </div>

              {waShareError ? (
                <p className="text-[11px] font-semibold text-rose-600">{waShareError}</p>
              ) : null}
            </form>
          </div>

        </div>

        {/* Footer info */}
        <div className="text-center pt-4 text-[10px] text-slate-400 font-medium">
          Powered by <span className="font-bold text-slate-600">SmartCard Pro</span>
        </div>

        {/* Lead / Inquiry / About Modal */}
        {showInquiryModal ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
            onClick={() => setShowInquiryModal(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 text-left shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Connect with {card.full_name}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowInquiryModal(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {card.bio ? (
                <div className="mb-4 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 border border-slate-100">
                  <p className="font-bold text-slate-800 mb-1">About</p>
                  {card.bio}
                </div>
              ) : null}

              <form onSubmit={handleSubmitLead} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="tel"
                  placeholder="Phone / WhatsApp"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <textarea
                  rows={3}
                  placeholder="Your message or inquiry..."
                  value={leadMsg}
                  onChange={(e) => setLeadMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                {leadFeedback ? (
                  <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                    {leadFeedback}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={leadSubmitting}
                  style={{ backgroundColor: theme.accentColor }}
                  className="w-full py-3 text-xs font-bold text-white transition rounded-xl hover:opacity-95 disabled:opacity-60 shadow-md"
                >
                  {leadSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        ) : null}

        {/* Full-Screen Gallery Lightbox Modal */}
        {lightboxIndex !== null && galleryUrls[lightboxIndex] ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
            onClick={() => setLightboxIndex(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close gallery preview"
              className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white backdrop-blur-md hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>

            <div
              className="relative flex w-full max-w-lg items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryUrls.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev - 1 + galleryUrls.length) % galleryUrls.length
                    )
                  }
                  aria-label="Previous image"
                  className="absolute left-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              ) : null}

              <img
                src={galleryUrls[lightboxIndex]}
                alt={`Gallery item ${lightboxIndex + 1}`}
                className="max-h-[80vh] w-full rounded-2xl object-contain shadow-2xl"
              />

              {galleryUrls.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % galleryUrls.length
                    )
                  }
                  aria-label="Next image"
                  className="absolute right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              ) : null}

              <div className="absolute -bottom-8 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                {lightboxIndex + 1} / {galleryUrls.length}
              </div>
            </div>
          </div>
        ) : null}

      </main>
    </div>
  );
}
