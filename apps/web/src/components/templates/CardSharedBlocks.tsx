import {
  DEFAULT_VISIBLE_SECTIONS,
  normalizeUrl,
  type BusinessCard,
  type VisibleSections,
} from '@smartcard/shared';
import {
  Calendar,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import React from 'react';
import { CardAvatarImage } from './CardMedia';

export interface BlockTheme {
  surfaceClass: string;
  headingClass: string;
  textClass: string;
  mutedClass: string;
  chipClass: string;
  accentColor: string;
  buttonRadiusClass: string;
  isDark?: boolean;
}

export function getCardInitials(fullName: string): string {
  return (
    fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'SC'
  );
}

export function getResolvedSections(card: BusinessCard): VisibleSections {
  return {
    ...DEFAULT_VISIBLE_SECTIONS,
    ...(card.visible_sections || {}),
  };
}

export function CardAvatar({
  card,
  accent,
  isDark,
  shapeClass = 'rounded-2xl',
  ringClass,
}: {
  card: BusinessCard;
  accent: string;
  isDark: boolean;
  shapeClass?: string;
  ringClass?: string;
}) {
  return (
    <CardAvatarImage
      avatarUrl={card.avatar_url}
      fullName={card.full_name}
      initials={getCardInitials(card.full_name)}
      accent={accent}
      isDark={isDark}
      shapeClass={shapeClass}
      ringClass={ringClass}
    />
  );
}

export function CardIdentityBlock({
  card,
  theme,
  centered = false,
  showAbout = true,
  eyebrow,
}: {
  card: BusinessCard;
  theme: BlockTheme;
  centered?: boolean;
  showAbout?: boolean;
  eyebrow?: string;
}) {
  return (
    <div className={centered ? 'text-center' : ''}>
      {eyebrow ? (
        <p
          style={{ color: theme.accentColor }}
          className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em]"
        >
          {eyebrow}
        </p>
      ) : null}
      <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${theme.headingClass}`}>
        {card.full_name}
      </h1>

      <div
        className={`mt-1.5 flex flex-wrap items-center gap-1.5 text-sm sm:text-base font-semibold ${
          centered ? 'justify-center' : ''
        }`}
      >
        <span style={{ color: theme.accentColor }} className="font-bold">
          {card.job_title}
        </span>
        {card.company ? (
          <>
            <span className={`${theme.mutedClass} opacity-60`}>•</span>
            <span className={theme.textClass}>{card.company}</span>
          </>
        ) : null}
      </div>

      {card.address ? (
        <div
          className={`mt-1.5 flex items-center gap-1.5 text-xs font-medium ${theme.mutedClass} ${
            centered ? 'justify-center' : ''
          }`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-75" />
          <span>{card.address}</span>
        </div>
      ) : null}

      {card.business_category ? (
        <div className={`mt-2.5 ${centered ? 'flex justify-center' : ''}`}>
          <span
            className={`inline-flex items-center gap-1 border px-3 py-1 text-xs font-semibold ${theme.buttonRadiusClass} ${theme.chipClass}`}
          >
            {card.business_category}
          </span>
        </div>
      ) : null}

      {card.tagline ? (
        <p className={`mt-2.5 text-sm italic ${theme.mutedClass}`}>
          “{card.tagline}”
        </p>
      ) : null}

      {showAbout && card.bio ? (
        <p className={`mt-3 text-sm leading-relaxed ${theme.mutedClass}`}>
          {card.bio}
        </p>
      ) : null}
    </div>
  );
}

export function ContactDetailsBlock({
  card,
  theme,
  showContact = true,
  showMap = true,
  title = 'Direct Contact',
  columns = 1,
}: {
  card: BusinessCard;
  theme: BlockTheme;
  showContact?: boolean;
  showMap?: boolean;
  title?: string;
  columns?: 1 | 2;
}) {
  if (!showContact && !showMap) return null;

  const items = [
    showContact && card.phone
      ? {
          label: 'Phone',
          value: card.phone,
          href: `tel:${card.phone}`,
          icon: Phone,
        }
      : null,
    showContact && card.email
      ? {
          label: 'Email',
          value: card.email,
          href: `mailto:${card.email}`,
          icon: Mail,
        }
      : null,
    showContact && card.website
      ? {
          label: 'Website',
          value: card.website.replace(/^https?:\/\//, ''),
          href: normalizeUrl(card.website),
          icon: Globe,
          external: true,
        }
      : null,
    showMap && (card.address || card.google_maps_url)
      ? {
          label: 'Location & Directions',
          value: card.address || 'Open on Google Maps',
          href: card.google_maps_url
            ? normalizeUrl(card.google_maps_url)
            : `https://maps.google.com/?q=${encodeURIComponent(card.address || '')}`,
          icon: MapPin,
          external: true,
        }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    href: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
    external?: boolean;
  }>;

  if (items.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <h2 className={`text-xs font-bold uppercase tracking-wider ${theme.mutedClass}`}>
        {title}
      </h2>
      <div
        className={`grid gap-2.5 ${
          columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.label}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              className={`flex items-center justify-between border p-3.5 transition hover:opacity-90 ${theme.buttonRadiusClass} ${theme.surfaceClass}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  style={{ backgroundColor: `${theme.accentColor}1A` }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                >
                  <Icon className="h-4 w-4" style={{ color: theme.accentColor }} />
                </div>
                <div className="min-w-0">
                  <p className={`text-[11px] font-medium ${theme.mutedClass}`}>{item.label}</p>
                  <p className={`truncate text-sm font-semibold ${theme.textClass}`}>
                    {item.value}
                  </p>
                </div>
              </div>
              <ExternalLink className={`h-4 w-4 shrink-0 ${theme.mutedClass}`} />
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function SocialLinksBlock({
  card,
  theme,
  title = 'Social Media & Links',
}: {
  card: BusinessCard;
  theme: BlockTheme;
  title?: string;
}) {
  const socials = card.social_links || {};
  const links = [
    socials.instagram ? { label: 'Instagram', url: socials.instagram } : null,
    socials.facebook ? { label: 'Facebook', url: socials.facebook } : null,
    socials.linkedin ? { label: 'LinkedIn', url: socials.linkedin } : null,
    socials.youtube ? { label: 'YouTube', url: socials.youtube } : null,
    socials.twitter ? { label: 'X / Twitter', url: socials.twitter } : null,
    socials.github ? { label: 'GitHub', url: socials.github } : null,
    socials.calendly ? { label: 'Book a Meeting', url: socials.calendly, isBooking: true } : null,
    socials.customUrl
      ? { label: socials.customLabel || 'Featured Link', url: socials.customUrl }
      : null,
  ].filter(Boolean) as Array<{ label: string; url: string; isBooking?: boolean }>;

  if (links.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <h2 className={`text-xs font-bold uppercase tracking-wider ${theme.mutedClass}`}>
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-2.5">
        {links.map((link) => (
          <a
            key={link.label}
            href={normalizeUrl(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center justify-between border px-3.5 py-2.5 text-sm font-semibold transition hover:opacity-85 ${theme.buttonRadiusClass} ${theme.surfaceClass} ${theme.textClass}`}
          >
            <span className="flex items-center gap-2 truncate">
              {link.isBooking ? (
                <Calendar className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
              ) : null}
              <span className="truncate">{link.label}</span>
            </span>
            <ExternalLink className={`h-3.5 w-3.5 shrink-0 ${theme.mutedClass}`} />
          </a>
        ))}
      </div>
    </div>
  );
}

export function ServicesBlock({
  card,
  theme,
  title = 'Services & Offerings',
  layout = 'chips',
}: {
  card: BusinessCard;
  theme: BlockTheme;
  title?: string;
  layout?: 'chips' | 'grid';
}) {
  if (!card.services || card.services.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <h2 className={`text-xs font-bold uppercase tracking-wider ${theme.mutedClass}`}>
        {title}
      </h2>
      {layout === 'grid' ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {card.services.map((service, i) => (
            <div
              key={`${service}-${i}`}
              className={`flex items-center gap-2.5 border px-3.5 py-2.5 text-xs font-semibold ${theme.buttonRadiusClass} ${theme.surfaceClass} ${theme.textClass}`}
            >
              <span
                style={{ backgroundColor: theme.accentColor }}
                className="h-2 w-2 shrink-0 rounded-full"
              />
              <span className="truncate">{service}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {card.services.map((service, i) => (
            <span
              key={`${service}-${i}`}
              className={`border px-3 py-1 text-xs font-semibold ${theme.buttonRadiusClass} ${theme.chipClass}`}
            >
              {service}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function TemplateFooter({ isDark }: { isDark: boolean }) {
  return (
    <div
      className={`border-t pt-5 text-center text-xs ${
        isDark ? 'border-white/10 text-zinc-500' : 'border-slate-200 text-slate-400'
      }`}
    >
      Powered by{' '}
      <a
        href="/"
        className={`font-semibold hover:underline ${
          isDark ? 'text-zinc-300' : 'text-slate-600'
        }`}
      >
        SmartCard Pro
      </a>
    </div>
  );
}
