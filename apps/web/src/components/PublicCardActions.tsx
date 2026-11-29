'use client';

import {
  buildCardPdfContent,
  buildDirectWhatsAppChatUrl,
  buildVCardContent,
  buildWhatsAppShareUrl,
  normalizeUrl,
  type BusinessCard,
  type ButtonStyleOption,
} from '@smartcard/shared';
import {
  Check,
  Copy,
  Download,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import React, { useEffect, useRef, useState } from 'react';
import { getButtonRadiusClass } from './templates/templateConfig';

interface PublicCardActionsProps {
  card: BusinessCard;
  publicUrl: string;
  isDark?: boolean;
  buttonStyle?: ButtonStyleOption;
  showInquiry?: boolean;
  previewMode?: boolean;
}

const QR_LEVELS = ['M', 'Q', 'H'] as const;

export function PublicCardActions({
  card,
  publicUrl,
  isDark = false,
  buttonStyle = 'rounded',
  showInquiry = true,
  previewMode = false,
}: PublicCardActionsProps) {
  const qrWrapRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrVersion, setQrVersion] = useState(0);
  const [qrStatus, setQrStatus] = useState<string | null>(null);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadMsg, setLeadMsg] = useState('');
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadFeedback, setLeadFeedback] = useState<string | null>(null);

  const qrLevel = QR_LEVELS[qrVersion % QR_LEVELS.length];

  useEffect(() => {
    if (previewMode || !card.slug) return;
    fetch(`/api/public/${encodeURIComponent(card.slug)}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: 'view',
        referrer: typeof document !== 'undefined' ? document.referrer : null,
      }),
    }).catch(() => {});
  }, [card.slug, previewMode]);

  const trackEvent = (eventType: 'whatsapp_click' | 'save_contact' | 'qr_scan') => {
    if (previewMode || !card.slug) return;
    fetch(`/api/public/${encodeURIComponent(card.slug)}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_type: eventType }),
      keepalive: true,
    }).catch(() => {});
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareCard = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${card.full_name} — Digital Business Card`,
          text: `Hello, here is ${card.full_name}'s digital business card:`,
          url: publicUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to WhatsApp share URL
      }
    }
    window.open(whatsappShareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPdf = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (previewMode || !card.slug) {
      e.preventDefault();
      const pdfContent = buildCardPdfContent(card, publicUrl);
      triggerBlobDownload(
        new Blob([pdfContent], { type: 'application/pdf' }),
        `${card.slug || 'digital-card'}.pdf`
      );
    }
  };

  const handleSaveContact = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (previewMode || !card.slug) {
      e.preventDefault();
      const vcf = buildVCardContent(card, publicUrl);
      triggerBlobDownload(
        new Blob([vcf], { type: 'text/vcard;charset=utf-8' }),
        `${card.slug || 'contact'}.vcf`
      );
      return;
    }
    trackEvent('save_contact');
  };

  const getQrCanvas = (): HTMLCanvasElement | null => {
    return qrWrapRef.current?.querySelector('canvas') || null;
  };

  const handleDownloadQrPng = () => {
    const canvas = getQrCanvas();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      triggerBlobDownload(blob, `${card.slug || 'smartcard'}-qr.png`);
      setQrStatus('QR code PNG downloaded.');
      setTimeout(() => setQrStatus(null), 2500);
    }, 'image/png');
  };

  const handleShareQrImage = async () => {
    const canvas = getQrCanvas();
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${card.slug || 'smartcard'}-qr.png`, {
        type: 'image/png',
      });
      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            title: `${card.full_name} QR Code`,
            text: `Scan to open ${card.full_name}'s digital business card: ${publicUrl}`,
            files: [file],
          });
          return;
        } catch {
          // Fall back to PNG download if share canceled
        }
      }
      triggerBlobDownload(blob, `${card.slug || 'smartcard'}-qr.png`);
      setQrStatus('QR PNG downloaded (share sheet unavailable in this browser).');
      setTimeout(() => setQrStatus(null), 2500);
    }, 'image/png');
  };

  const handleRegenerateQr = () => {
    setQrVersion((v) => v + 1);
    setQrStatus(`QR regenerated (ECC Level ${QR_LEVELS[(qrVersion + 1) % QR_LEVELS.length]}).`);
    setTimeout(() => setQrStatus(null), 2200);
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim()) return;
    if (previewMode) {
      setLeadName('');
      setLeadPhone('');
      setLeadEmail('');
      setLeadMsg('');
      setLeadFeedback('Live Preview: Visitor inquiries are sent directly to your card Leads inbox.');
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
      setLeadFeedback('Inquiry sent! They will receive it in SmartCard Pro.');
    } catch {
      setLeadFeedback('Network error. Please try again.');
    } finally {
      setLeadSubmitting(false);
    }
  };

  const whatsappDirectUrl = card.whatsapp
    ? buildDirectWhatsAppChatUrl(card.whatsapp, card.full_name)
    : null;

  const whatsappShareUrl = buildWhatsAppShareUrl({
    cardName: card.full_name,
    jobTitle: card.job_title,
    company: card.company,
    publicUrl,
  });

  const vcardUrl =
    !previewMode && card.slug
      ? `/api/public/${encodeURIComponent(card.slug)}/vcard`
      : '#';

  const pdfUrl =
    !previewMode && card.slug
      ? `/api/public/${encodeURIComponent(card.slug)}/pdf`
      : '#';

  const radiusClass = getButtonRadiusClass(buttonStyle);
  const accent = card.accent_color || '#2563EB';
  const isOutline = buttonStyle === 'outline';

  const secondaryBtnClass = isDark
    ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10 hover:text-white'
    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900';

  const quickActions = [
    card.phone
      ? {
          key: 'call',
          label: 'Call',
          href: `tel:${card.phone}`,
          icon: Phone,
          color: accent,
          bg: isDark ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100' : 'bg-slate-100 hover:bg-slate-200 text-slate-800',
        }
      : null,
    whatsappDirectUrl
      ? {
          key: 'whatsapp',
          label: 'WhatsApp',
          href: whatsappDirectUrl,
          icon: MessageCircle,
          color: '#10B981',
          bg: isDark ? 'bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800',
          onClick: () => trackEvent('whatsapp_click'),
          external: true,
        }
      : null,
    card.email
      ? {
          key: 'email',
          label: 'Email',
          href: `mailto:${card.email}`,
          icon: Mail,
          color: accent,
          bg: isDark ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100' : 'bg-slate-100 hover:bg-slate-200 text-slate-800',
        }
      : null,
    card.website
      ? {
          key: 'website',
          label: 'Website',
          href: normalizeUrl(card.website),
          icon: Globe,
          color: accent,
          bg: isDark ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100' : 'bg-slate-100 hover:bg-slate-200 text-slate-800',
          external: true,
        }
      : null,
    card.address || card.google_maps_url
      ? {
          key: 'location',
          label: 'Directions',
          href: card.google_maps_url
            ? normalizeUrl(card.google_maps_url)
            : `https://maps.google.com/?q=${encodeURIComponent(card.address || '')}`,
          icon: MapPin,
          color: accent,
          bg: isDark ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100' : 'bg-slate-100 hover:bg-slate-200 text-slate-800',
          external: true,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
    color: string;
    bg: string;
    onClick?: () => void;
    external?: boolean;
  }>;

  return (
    <>
      <div className="space-y-4">
        {/* Quick Connect Action Dock */}
        {quickActions.length > 0 ? (
          <div
            className={`flex items-center justify-around gap-1.5 rounded-2xl border p-2 backdrop-blur-sm sm:gap-2 sm:p-2.5 ${
              isDark
                ? 'border-zinc-800/80 bg-zinc-900/60'
                : 'border-slate-200/80 bg-slate-50/80'
            }`}
          >
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <a
                  key={action.key}
                  href={action.href}
                  target={action.external ? '_blank' : undefined}
                  rel={action.external ? 'noopener noreferrer' : undefined}
                  onClick={action.onClick}
                  className="group flex flex-1 flex-col items-center gap-1 py-0.5 text-center transition"
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition group-hover:scale-105 active:scale-95 ${action.bg}`}
                  >
                    <Icon className="h-5 w-5" style={{ color: action.color }} />
                  </div>
                  <span
                    className={`text-[10px] font-semibold tracking-tight ${
                      isDark ? 'text-zinc-400' : 'text-slate-600'
                    }`}
                  >
                    {action.label}
                  </span>
                </a>
              );
            })}
          </div>
        ) : null}

        {/* Primary CTAs: Save Contact & Exchange Contact */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <a
            href={vcardUrl}
            onClick={handleSaveContact}
            style={
              isOutline
                ? { borderColor: accent, color: accent, borderWidth: 2 }
                : { backgroundColor: accent }
            }
            className={`flex flex-1 items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold shadow-md transition hover:opacity-95 active:scale-[0.99] ${radiusClass} ${
              isOutline ? 'bg-transparent' : 'text-white'
            }`}
          >
            <Download className="h-4 w-4" />
            Save Contact
          </a>

          {showInquiry ? (
            <button
              type="button"
              onClick={() => {
                setLeadFeedback(null);
                setShowLeadModal(true);
              }}
              className={`flex flex-1 items-center justify-center gap-2 border px-5 py-3.5 text-sm font-bold shadow-sm transition active:scale-[0.99] ${radiusClass} ${
                isDark
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Send className="h-4 w-4" style={{ color: accent }} />
              Exchange Contact
            </button>
          ) : null}
        </div>

        {/* Utilities: Share, QR, Copy Link, PDF */}
        <div className="grid grid-cols-4 gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleShareCard}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 border py-2.5 px-1.5 text-xs font-semibold shadow-sm transition hover:opacity-90 ${radiusClass} ${secondaryBtnClass}`}
            title="Share Digital Card"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span className="truncate">Share</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQrStatus(null);
              setShowQr(true);
            }}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 border py-2.5 px-1.5 text-xs font-semibold shadow-sm transition hover:opacity-90 ${radiusClass} ${secondaryBtnClass}`}
            title="View QR Code"
          >
            <QrCode className="h-4 w-4 shrink-0" />
            <span className="truncate">QR Code</span>
          </button>

          <button
            type="button"
            onClick={handleCopyUrl}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 border py-2.5 px-1.5 text-xs font-semibold shadow-sm transition hover:opacity-90 ${radiusClass} ${secondaryBtnClass}`}
            title="Copy Public Card Link"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="truncate text-emerald-600 font-bold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0" />
                <span className="truncate">Copy</span>
              </>
            )}
          </button>

          <a
            href={pdfUrl}
            onClick={handleDownloadPdf}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 border py-2.5 px-1.5 text-xs font-semibold shadow-sm transition hover:opacity-90 ${radiusClass} ${secondaryBtnClass}`}
            title="Download PDF Card"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="truncate">PDF</span>
          </a>
        </div>
      </div>

      {showLeadModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setShowLeadModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Connect with {card.full_name}
              </h3>
              <button
                type="button"
                onClick={() => setShowLeadModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitLead} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="tel"
                placeholder="Phone / WhatsApp Number"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <textarea
                rows={3}
                placeholder="Message or inquiry..."
                value={leadMsg}
                onChange={(e) => setLeadMsg(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              {leadFeedback ? (
                <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                  {leadFeedback}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={leadSubmitting}
                style={{ backgroundColor: accent }}
                className={`w-full py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60 ${radiusClass}`}
              >
                {leadSubmitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {showQr ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setShowQr(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                QR Code — {card.full_name}
              </h3>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div
              ref={qrWrapRef}
              className="mx-auto inline-flex rounded-2xl border border-slate-200 bg-white p-4"
            >
              <QRCodeCanvas
                key={qrVersion}
                value={publicUrl}
                size={210}
                level={qrLevel}
                includeMargin
                fgColor="#0f172a"
                bgColor="#ffffff"
              />
            </div>
            <p className="mt-3 truncate text-xs font-medium text-blue-600">{publicUrl}</p>
            {qrStatus ? (
              <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                {qrStatus}
              </p>
            ) : null}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadQrPng}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={handleShareQrImage}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share QR Image
              </button>
            </div>

            <button
              type="button"
              onClick={handleRegenerateQr}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate QR Code
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
