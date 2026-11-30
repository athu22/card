import { DEFAULT_VISIBLE_SECTIONS, getTemplateById } from './templates';
import type {
  BusinessCard,
  CardFormValues,
  CardProduct,
  CommunityMembership,
  PublicCommunityMembership,
} from './types';

export function slugifyName(input: string): string {
  const base = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return base.slice(0, 60) || 'card';
}

export function normalizeUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function formatPhoneForWhatsApp(phone: string | null | undefined): string {
  if (!phone) return '';
  return phone.replace(/[^\d]/g, '');
}

export function buildPublicCardUrl(baseDomain: string, slug: string): string {
  const cleanBase = baseDomain.replace(/\/+$/, '');
  return `${cleanBase}/card/${slug}`;
}

export function buildWhatsAppShareUrl(params: {
  cardName: string;
  jobTitle?: string | null;
  company?: string | null;
  publicUrl: string;
  recipientPhone?: string | null;
  phone?: string | null;
  tagline?: string | null;
  bio?: string | null;
  services?: string[] | null;
  customMessage?: string;
}): string {
  const rolePart = params.jobTitle
    ? params.company
      ? `${params.jobTitle} • ${params.company}`
      : params.jobTitle
    : params.company || '';

  const lines: string[] = [`*${params.cardName}*`];
  if (rolePart) lines.push(rolePart);

  const summary = params.tagline?.trim() || params.bio?.trim();
  if (summary) {
    lines.push(summary.length > 140 ? `${summary.slice(0, 137)}...` : summary);
  }
  if (params.phone?.trim()) {
    lines.push(`Phone: ${params.phone.trim()}`);
  }
  if (Array.isArray(params.services) && params.services.length > 0) {
    lines.push(`Services: ${params.services.slice(0, 4).join(', ')}`);
  }
  lines.push('', `View Digital Card:`, params.publicUrl);

  const text = params.customMessage || lines.join('\n');

  let digits = formatPhoneForWhatsApp(params.recipientPhone);
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }

  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildDirectWhatsAppChatUrl(
  whatsappNumber: string,
  recipientName?: string | null
): string {
  const digits = formatPhoneForWhatsApp(whatsappNumber);
  const greeting = recipientName
    ? `Hi ${recipientName}, I found your digital business card on SmartCard Pro and would like to connect.`
    : `Hi, I found your digital business card and would like to connect.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`;
}

export function buildVCardContent(card: BusinessCard, publicUrl: string): string {
  const escapeVCard = (val: string | null | undefined) =>
    (val || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

  const nameParts = card.full_name.trim().split(/\s+/);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ') || '';

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`,
    `FN:${escapeVCard(card.full_name)}`,
  ];

  if (card.company) lines.push(`ORG:${escapeVCard(card.company)}`);
  if (card.job_title) lines.push(`TITLE:${escapeVCard(card.job_title)}`);
  if (card.phone) lines.push(`TEL;TYPE=CELL,VOICE:${card.phone.trim()}`);
  if (card.whatsapp && card.whatsapp !== card.phone) {
    lines.push(`TEL;TYPE=MSG:${card.whatsapp.trim()}`);
  }
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET,WORK:${card.email.trim()}`);
  if (card.website) lines.push(`URL:${normalizeUrl(card.website)}`);
  lines.push(`URL;TYPE=DigitalCard:${publicUrl}`);
  if (card.address) lines.push(`ADR;TYPE=WORK:;;${escapeVCard(card.address)};;;;`);
  if (card.bio) lines.push(`NOTE:${escapeVCard(card.bio)}`);
  lines.push('END:VCARD');

  return lines.join('\r\n');
}

function sanitizePdfText(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapPdfLines(text: string, maxChars = 76): string[] {
  const words = sanitizePdfText(text).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a valid, self-contained single-page PDF 1.4 document summarizing
 * a customer's digital business card (no external native or npm dependencies).
 */
export function buildCardPdfContent(card: BusinessCard, publicUrl: string): string {
  const ops: string[] = [];
  let y = 748;

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    size: number,
    bold = false,
    rgb: [number, number, number] = [0.06, 0.09, 0.16]
  ) => {
    const safe = sanitizePdfText(text);
    if (!safe) return;
    ops.push(
      `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x} ${yPos} Tm (${safe}) Tj ET`
    );
  };

  // Top accent bar
  ops.push('0.145 0.388 0.922 rg 48 764 516 6 re f');

  drawText(card.full_name, 48, y, 22, true, [0.06, 0.09, 0.16]);
  y -= 22;

  const roleLine = card.company
    ? `${card.job_title} | ${card.company}`
    : card.job_title;
  drawText(roleLine, 48, y, 12, true, [0.145, 0.388, 0.922]);
  y -= 18;

  if (card.business_category) {
    drawText(`Category: ${card.business_category}`, 48, y, 10, false, [0.39, 0.45, 0.55]);
    y -= 16;
  }

  // Divider
  ops.push('0.88 0.91 0.94 rg 48 ' + y + ' 516 1 re f');
  y -= 20;

  if (card.tagline) {
    for (const line of wrapPdfLines(`"${card.tagline}"`, 78).slice(0, 2)) {
      drawText(line, 48, y, 10, false, [0.28, 0.33, 0.41]);
      y -= 14;
    }
    y -= 4;
  }

  if (card.bio) {
    drawText('ABOUT', 48, y, 9, true, [0.39, 0.45, 0.55]);
    y -= 14;
    for (const line of wrapPdfLines(card.bio, 82).slice(0, 6)) {
      drawText(line, 48, y, 10, false, [0.15, 0.2, 0.28]);
      y -= 14;
    }
    y -= 8;
  }

  drawText('CONTACT INFORMATION', 48, y, 9, true, [0.39, 0.45, 0.55]);
  y -= 15;

  const contactRows: Array<[string, string | null | undefined]> = [
    ['Phone', card.phone],
    ['WhatsApp', card.whatsapp],
    ['Email', card.email],
    ['Website', card.website],
    ['Address', card.address],
    ['Public Card', publicUrl],
  ];

  for (const [label, value] of contactRows) {
    if (!value) continue;
    for (const line of wrapPdfLines(`${label}: ${value}`, 80).slice(0, 2)) {
      drawText(line, 48, y, 10, false, [0.06, 0.09, 0.16]);
      y -= 14;
    }
  }

  if (card.services && card.services.length > 0 && y > 130) {
    y -= 8;
    drawText('SERVICES', 48, y, 9, true, [0.39, 0.45, 0.55]);
    y -= 14;
    for (const line of wrapPdfLines(card.services.join('  |  '), 82).slice(0, 4)) {
      drawText(line, 48, y, 10, false, [0.15, 0.2, 0.28]);
      y -= 14;
    }
  }

  const socialEntries = Object.entries(card.social_links || {}).filter(
    ([k, v]) => k !== 'customLabel' && typeof v === 'string' && v.trim().length > 0
  );
  if (socialEntries.length > 0 && y > 100) {
    y -= 8;
    drawText('SOCIAL & LINKS', 48, y, 9, true, [0.39, 0.45, 0.55]);
    y -= 14;
    for (const [k, v] of socialEntries.slice(0, 5)) {
      if (y < 70) break;
      drawText(`${k}: ${v}`, 48, y, 9, false, [0.2, 0.25, 0.33]);
      y -= 13;
    }
  }

  drawText(`Generated by SmartCard Pro - ${publicUrl}`, 48, 42, 8, false, [0.45, 0.5, 0.58]);

  const stream = ops.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return pdf;
}

export function createEmptyCardFormValues(
  templateId: string | null | undefined = 'classic-professional'
): CardFormValues {
  const tpl = getTemplateById(templateId);
  return {
    template_id: tpl.id,
    full_name: '',
    job_title: '',
    company: '',
    business_category: '',
    tagline: '',
    bio: '',
    email: '',
    phone: '',
    whatsapp: '',
    website: '',
    address: '',
    google_maps_url: '',
    avatar_url: '',
    cover_url: '',
    logo_url: '',
    gallery_urls: [],
    accent_color: tpl.previewAccent,
    font_family: tpl.defaultFont,
    button_style: tpl.defaultButtonStyle,
    visible_sections: { ...DEFAULT_VISIBLE_SECTIONS },
    social_links: {
      linkedin: '',
      instagram: '',
      twitter: '',
      github: '',
      youtube: '',
      facebook: '',
      calendly: '',
      customLabel: '',
      customUrl: '',
    },
    services: [],
    products: [],
    preferred_slug: '',
  };
}

export function createSampleBusinessCard(
  templateId: string | null | undefined = 'classic-professional'
): BusinessCard {
  const tpl = getTemplateById(templateId);
  const now = '2026-01-01T00:00:00.000Z';

  return {
    id: 'sample-preview-card',
    user_id: 'sample-preview-user',
    slug: 'rahul-patil',
    status: 'published',
    template_id: tpl.id,
    full_name: 'Rahul Patil',
    job_title: 'Founder & Principal Advisor',
    company: 'SmartCard Technologies',
    business_category: tpl.category,
    tagline: 'Connecting clients faster with instant hosted business cards',
    bio: 'Trusted partner delivering modern client experiences with instant QR sharing, direct WhatsApp connect, and real-time digital website hosting.',
    email: 'rahul@smartcardpro.app',
    phone: '+91 98765 43210',
    whatsapp: '+91 98765 43210',
    website: 'https://smartcardpro.app',
    address: 'Baner Road, Pune, Maharashtra',
    google_maps_url: 'https://maps.google.com/?q=Baner+Road+Pune',
    avatar_url: null,
    cover_url: null,
    logo_url: null,
    gallery_urls: [],
    accent_color: tpl.previewAccent,
    font_family: tpl.defaultFont,
    button_style: tpl.defaultButtonStyle,
    visible_sections: { ...DEFAULT_VISIBLE_SECTIONS },
    social_links: {
      instagram: 'https://instagram.com/smartcardpro',
      facebook: 'https://facebook.com/smartcardpro',
      linkedin: 'https://linkedin.com/in/rahul-patil',
      youtube: 'https://youtube.com/@smartcardpro',
      twitter: 'https://x.com/smartcardpro',
      calendly: 'https://calendly.com/smartcardpro',
    },
    services: ['Strategy & Advisory', 'Digital Transformation', '24/7 Client Support'],
    products: [],
    communities_title: 'Communities & Associations',
    communities_layout: 'grid',
    communities: [],
    views_count: 1420,
    whatsapp_clicks_count: 318,
    is_featured: true,
    published_at: now,
    deactivated_at: null,
    created_at: now,
    updated_at: now,
  };
}

export function resolveCardGalleryRows(card: {
  gallery_urls?: string[] | null;
  social_links?: unknown;
}): [string[], string[], string[]] {
  const rawRows = (card.social_links as { gallery_rows?: unknown } | null | undefined)
    ?.gallery_rows;

  if (Array.isArray(rawRows)) {
    const cleanRow = (row: unknown): string[] =>
      Array.isArray(row)
        ? row.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : [];
    const r0 = cleanRow(rawRows[0]);
    const r1 = cleanRow(rawRows[1]);
    const r2 = cleanRow(rawRows[2]);
    if (r0.length > 0 || r1.length > 0 || r2.length > 0) {
      return [r0, r1, r2];
    }
  }

  const legacy = resolveCardGalleryUrls(card);
  if (legacy.length === 0) return [[], [], []];
  return [legacy, [], []];
}

export function resolveCardGalleryUrls(card: {
  gallery_urls?: string[] | null;
  social_links?: unknown;
}): string[] {
  const rawRows = (card.social_links as { gallery_rows?: unknown } | null | undefined)
    ?.gallery_rows;
  if (Array.isArray(rawRows)) {
    const flattened: string[] = [];
    for (const row of rawRows.slice(0, 3)) {
      if (Array.isArray(row)) {
        for (const u of row) {
          if (typeof u === 'string' && u.trim().length > 0 && !flattened.includes(u)) {
            flattened.push(u);
          }
        }
      }
    }
    if (flattened.length > 0) return flattened;
  }

  if (Array.isArray(card.gallery_urls) && card.gallery_urls.length > 0) {
    return card.gallery_urls.filter((u) => typeof u === 'string' && u.trim().length > 0);
  }
  const fallback = (card.social_links as { gallery_urls?: unknown } | null | undefined)
    ?.gallery_urls;
  if (Array.isArray(fallback)) {
    return fallback.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
  }
  return [];
}

export function resolveCardProducts(card: {
  products?: CardProduct[] | null;
  social_links?: unknown;
}): CardProduct[] {
  const raw = Array.isArray(card.products) && card.products.length > 0
    ? card.products
    : (card.social_links as { products?: unknown } | null | undefined)?.products;

  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (p): p is CardProduct =>
        Boolean(p && typeof p === 'object' && typeof p.name === 'string' && p.name.trim())
    )
    .map((p, idx) => ({
      id: p.id || `prod-${idx + 1}`,
      name: p.name.trim(),
      photo_url: p.photo_url?.trim() || null,
      price: p.price?.trim() || null,
      description: p.description?.trim() || null,
      link_url: p.link_url?.trim() || null,
    }));
}

export function isExpiredTimestamp(isoDate: string | null | undefined): boolean {
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;
  return ts <= Date.now();
}

export function computeExpiryIsoFromYears(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString();
}

export function resolveGoogleMapsEmbedUrl(
  googleMapsUrl: string | null | undefined,
  address: string | null | undefined
): string | null {
  const rawUrl = googleMapsUrl?.trim() || '';
  const rawAddress = address?.trim() || '';

  if (rawUrl) {
    if (rawUrl.includes('output=embed') || rawUrl.includes('/maps/embed')) {
      return rawUrl;
    }

    // Extract @lat,lng from standard Google Maps URLs
    const coordMatch = rawUrl.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (coordMatch) {
      return `https://maps.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
    }

    try {
      const parsed = new URL(normalizeUrl(rawUrl));
      const qParam = parsed.searchParams.get('q') || parsed.searchParams.get('query');
      if (qParam) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(qParam)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      }
      const llParam = parsed.searchParams.get('ll');
      if (llParam) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(llParam)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      }
      const placeMatch = parsed.pathname.match(/\/place\/([^/]+)/);
      if (placeMatch?.[1]) {
        const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
        return `https://maps.google.com/maps?q=${encodeURIComponent(placeName)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      }
    } catch {
      // Ignore malformed URL and fall back to address
    }
  }

  if (rawAddress) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(rawAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }

  return null;
}

export const COMMUNITY_SUGGESTIONS: Array<{
  short_code: string;
  name: string;
  website_url?: string;
}> = [
  { short_code: 'BNI', name: 'Business Network International', website_url: 'https://www.bni.com' },
  {
    short_code: 'CREDAI',
    name: "Confederation of Real Estate Developers' Associations of India",
    website_url: 'https://credai.org',
  },
  { short_code: 'Rotary', name: 'Rotary Club', website_url: 'https://www.rotary.org' },
  { short_code: 'Lions', name: 'Lions Club', website_url: 'https://www.lionsclubs.org' },
  { short_code: 'JCI', name: 'Junior Chamber International', website_url: 'https://jci.cc' },
  { short_code: 'Chamber', name: 'Chamber of Commerce' },
  { short_code: 'TiE', name: 'TiE (The Indus Entrepreneurs)', website_url: 'https://tie.org' },
  { short_code: 'NIMA', name: 'NIMA' },
];

export function sanitizePublicCommunities(
  rows: Array<Partial<CommunityMembership>> | null | undefined
): PublicCommunityMembership[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row) => row && row.id && row.card_id && row.name && row.is_visible !== false)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((row) => ({
      id: row.id!,
      card_id: row.card_id!,
      name: row.name!,
      short_code: row.short_code ?? null,
      logo_url: row.logo_url ?? null,
      chapter_name: row.chapter_name ?? null,
      member_name: row.member_name ?? null,
      membership_id: row.show_membership_id ? (row.membership_id ?? null) : null,
      show_membership_id: Boolean(row.show_membership_id),
      designation: row.designation ?? null,
      start_year: typeof row.start_year === 'number' ? row.start_year : null,
      description: row.description ?? null,
      website_url: row.website_url ?? null,
      sort_order: row.sort_order ?? 0,
    }));
}
